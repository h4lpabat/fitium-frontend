import axios, {
  AxiosError,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

type HttpModule = typeof import("./http");

type FakeSnapshot = {
  accessToken: string | null;
  refreshToken: string | null;
  marker: string;
};

type FakeSession = { accessToken: string; refreshToken: string };

// axios.create copies the defaults, so the adapter must be installed before
// http.ts is imported.
const adapter = vi.fn<AxiosAdapter>();

let httpModule: HttpModule;
let unregisterBridge: (() => void) | null = null;

function respond(
  config: InternalAxiosRequestConfig,
  status: number,
  body: unknown,
): Promise<AxiosResponse> {
  const response: AxiosResponse = {
    data: body,
    status,
    statusText: String(status),
    headers: {},
    config,
  };

  if (status >= 400) {
    return Promise.reject(
      new AxiosError(
        `Request failed with status code ${status}`,
        AxiosError.ERR_BAD_REQUEST,
        config,
        undefined,
        response,
      ),
    );
  }

  return Promise.resolve(response);
}

function createFakeBridge(initialSnapshot: FakeSnapshot) {
  let currentSnapshot = initialSnapshot;

  return {
    setSnapshot: (snapshot: FakeSnapshot) => {
      currentSnapshot = snapshot;
    },
    readLatestSession: vi.fn(() => currentSnapshot),
    adoptLatestSession: vi.fn<(snapshot: FakeSnapshot) => void>(),
    // Like the real store: the retried request reads the refreshed tokens.
    storeRefreshedSession: vi.fn((session: FakeSession) => {
      currentSnapshot = { ...session, marker: "refreshed" };
    }),
    clearSessionKeepingReason: vi.fn<() => void>(),
    expireSession: vi.fn<() => void>(),
  };
}

function authorizationOf(config: InternalAxiosRequestConfig): string {
  return String(config.headers?.Authorization ?? "");
}

beforeAll(async () => {
  axios.defaults.adapter = adapter;
  httpModule = await import("./http");
});

beforeEach(() => {
  adapter.mockReset();
});

afterEach(() => {
  unregisterBridge?.();
  unregisterBridge = null;
});

describe("http session bridge: without a registered bridge", () => {
  it("sends no Authorization header", async () => {
    adapter.mockImplementation((config) => respond(config, 200, { data: "ok" }));

    await httpModule.http.get("/products");

    expect(authorizationOf(adapter.mock.calls[0][0])).toBe("");
  });

  it("rejects a 401 without calling /auth/refresh", async () => {
    adapter.mockImplementation((config) =>
      respond(config, 401, { message: "expired" }),
    );

    const error = await httpModule.http.get("/products").catch((caught) => caught);

    expect(axios.isAxiosError(error)).toBe(true);
    expect(adapter).toHaveBeenCalledTimes(1);
  });
});

describe("http session bridge: with a registered bridge", () => {
  it("sends the bridge access token as a Bearer header", async () => {
    const bridge = createFakeBridge({
      accessToken: "bridge-access",
      refreshToken: "bridge-refresh",
      marker: "a",
    });
    unregisterBridge = httpModule.configureSessionBridge(bridge);
    adapter.mockImplementation((config) => respond(config, 200, { data: "ok" }));

    await httpModule.http.get("/products");

    expect(authorizationOf(adapter.mock.calls[0][0])).toBe("Bearer bridge-access");
  });

  it("the returned function unregisters the bridge", async () => {
    const bridge = createFakeBridge({
      accessToken: "bridge-access",
      refreshToken: "bridge-refresh",
      marker: "a",
    });
    httpModule.configureSessionBridge(bridge)();
    adapter.mockImplementation((config) => respond(config, 200, { data: "ok" }));

    await httpModule.http.get("/products");

    expect(authorizationOf(adapter.mock.calls[0][0])).toBe("");
  });

  it("stores the refreshed session and retries with the new token", async () => {
    const bridge = createFakeBridge({
      accessToken: "old-access",
      refreshToken: "old-refresh",
      marker: "a",
    });
    unregisterBridge = httpModule.configureSessionBridge(bridge);
    const refreshedSession = { accessToken: "new-access", refreshToken: "new-refresh" };
    adapter.mockImplementation((config) => {
      if (config.url === "/auth/refresh") {
        return respond(config, 200, { data: refreshedSession });
      }

      return authorizationOf(config) === "Bearer new-access"
        ? respond(config, 200, { data: "ok" })
        : respond(config, 401, { message: "expired" });
    });

    const response = await httpModule.http.get("/products");

    expect(response.data).toEqual({ data: "ok" });
    expect(bridge.storeRefreshedSession).toHaveBeenCalledWith(refreshedSession);
    const refreshCall = adapter.mock.calls.find(
      ([config]) => config.url === "/auth/refresh",
    );
    expect(JSON.parse(String(refreshCall?.[0].data))).toEqual({
      refreshToken: "old-refresh",
    });
  });

  it("adopts the exact snapshot when another tab already refreshed", async () => {
    const bridge = createFakeBridge({
      accessToken: "old-access",
      refreshToken: "old-refresh",
      marker: "before",
    });
    unregisterBridge = httpModule.configureSessionBridge(bridge);
    const otherTabSnapshot = {
      accessToken: "tab-access",
      refreshToken: "tab-refresh",
      marker: "other-tab",
    };
    adapter.mockImplementation((config) => {
      if (authorizationOf(config) === "Bearer tab-access") {
        return respond(config, 200, { data: "ok" });
      }

      // The other tab rotates the tokens while this request is in flight.
      bridge.setSnapshot(otherTabSnapshot);
      return respond(config, 401, { message: "expired" });
    });

    await httpModule.http.get("/products");

    expect(bridge.adoptLatestSession).toHaveBeenCalledWith(otherTabSnapshot);
    expect(
      adapter.mock.calls.some(([config]) => config.url === "/auth/refresh"),
    ).toBe(false);
  });

  it("a rejected refresh expires the session and rejects with SessionExpiredError", async () => {
    const bridge = createFakeBridge({
      accessToken: "old-access",
      refreshToken: "old-refresh",
      marker: "a",
    });
    unregisterBridge = httpModule.configureSessionBridge(bridge);
    adapter.mockImplementation((config) =>
      respond(config, 401, { message: "expired" }),
    );

    const error = await httpModule.http.get("/products").catch((caught) => caught);

    expect(httpModule.isSessionExpiredError(error)).toBe(true);
    expect(bridge.expireSession).toHaveBeenCalledTimes(1);
    expect(bridge.clearSessionKeepingReason).not.toHaveBeenCalled();
  });

  it("a 401 without a refresh token clears the session keeping its reason", async () => {
    const bridge = createFakeBridge({
      accessToken: "old-access",
      refreshToken: null,
      marker: "a",
    });
    unregisterBridge = httpModule.configureSessionBridge(bridge);
    adapter.mockImplementation((config) =>
      respond(config, 401, { message: "expired" }),
    );

    await httpModule.http.get("/products").catch(() => null);

    expect(bridge.clearSessionKeepingReason).toHaveBeenCalledTimes(1);
    expect(bridge.expireSession).not.toHaveBeenCalled();
  });
});
