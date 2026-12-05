import axios, {
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

type HttpModule = typeof import("@/shared/api/http");
type StoreModule = typeof import("@/features/auth/store/auth.store");
type BridgeModule = typeof import("@/features/auth/session-bridge");

// axios.create copies the defaults, so the adapter must be installed before
// http.ts is imported.
const adapter = vi.fn<AxiosAdapter>();

let httpModule: HttpModule;
let storeModule: StoreModule;
let bridgeModule: BridgeModule;
let unregisterBridge: (() => void) | null = null;

function respondOk(config: InternalAxiosRequestConfig): Promise<AxiosResponse> {
  return Promise.resolve({
    data: { data: "ok" },
    status: 200,
    statusText: "200",
    headers: {},
    config,
  });
}

beforeAll(async () => {
  axios.defaults.adapter = adapter;
  httpModule = await import("@/shared/api/http");
  storeModule = await import("@/features/auth/store/auth.store");
  bridgeModule = await import("@/features/auth/session-bridge");
});

beforeEach(() => {
  adapter.mockReset();
  adapter.mockImplementation(respondOk);
  localStorage.clear();
  storeModule.useAuthStore.getState().setSession({
    accessToken: "store-access",
    refreshToken: "store-refresh",
    user: { id: "u1", name: "Ana" },
  });
});

afterEach(() => {
  unregisterBridge?.();
  unregisterBridge = null;
  localStorage.clear();
});

describe("registerAuthSessionBridge", () => {
  it("the http client does not read the auth store until the bridge is registered", async () => {
    await httpModule.http.get("/products");

    expect(adapter.mock.calls[0][0].headers?.Authorization).toBeUndefined();
  });

  it("once registered, requests carry the auth store access token", async () => {
    unregisterBridge = bridgeModule.registerAuthSessionBridge();

    await httpModule.http.get("/products");

    expect(adapter.mock.calls[0][0].headers?.Authorization).toBe(
      "Bearer store-access",
    );
  });

  it("returns a function that disconnects the auth store again", async () => {
    bridgeModule.registerAuthSessionBridge()();

    await httpModule.http.get("/products");

    expect(adapter.mock.calls[0][0].headers?.Authorization).toBeUndefined();
  });
});
