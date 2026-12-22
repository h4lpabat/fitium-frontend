import axios, {
  AxiosError,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

type HttpModule = typeof import("@/shared/api/http");
type StoreModule = typeof import("@/features/auth/store/auth.store");
type BridgeModule = typeof import("@/features/auth/session-bridge");

// Integration of the shared http client with the auth store through the
// session bridge. The adapter is installed in axios.defaults BEFORE importing
// http.ts, because axios.create copies the defaults when creating the clients
// (http and refresh).
const adapter = vi.fn<AxiosAdapter>();

let httpModule: HttpModule;
let storeModule: StoreModule;

function respond(
  config: InternalAxiosRequestConfig,
  status: number,
  data: unknown,
): Promise<AxiosResponse> {
  const response: AxiosResponse = {
    data,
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

function seedSession() {
  storeModule.useAuthStore.getState().setSession({
    accessToken: "old-access",
    refreshToken: "old-refresh",
    user: { id: "u1", name: "Ana" },
  });
}

beforeAll(async () => {
  axios.defaults.adapter = adapter;
  httpModule = await import("@/shared/api/http");
  storeModule = await import("@/features/auth/store/auth.store");
  const bridgeModule: BridgeModule = await import("@/features/auth/session-bridge");
  bridgeModule.registerAuthSessionBridge();
});

beforeEach(() => {
  adapter.mockReset();
  localStorage.clear();
  storeModule.useAuthStore.setState({
    accessToken: null,
    refreshToken: null,
    user: null,
    sessionUpdatedAt: 0,
    endReason: null,
  });
});

afterEach(() => {
  localStorage.clear();
});

describe("cliente http: timeout", () => {
  it("el cliente compartido tiene un timeout de 15 s", () => {
    expect(httpModule.http.defaults.timeout).toBe(15_000);
  });

  it("la petición de refresh también usa timeout", async () => {
    seedSession();
    adapter.mockImplementation((config) => {
      if (config.url === "/auth/refresh") {
        return respond(config, 200, {
          data: {
            accessToken: "new-access",
            refreshToken: "new-refresh",
            user: { id: "u1", name: "Ana" },
          },
        });
      }

      const auth = String(config.headers?.Authorization ?? "");
      return auth === "Bearer new-access"
        ? respond(config, 200, { data: "ok" })
        : respond(config, 401, { message: "expirado" });
    });

    await httpModule.http.get("/products");

    const refreshCall = adapter.mock.calls.find(
      ([config]) => config.url === "/auth/refresh",
    );
    expect(refreshCall?.[0].timeout).toBe(15_000);
  });

  it("un error de timeout llega con un mensaje comprensible en español", async () => {
    adapter.mockImplementation((config) =>
      Promise.reject(
        new AxiosError(
          "timeout of 15000ms exceeded",
          AxiosError.ECONNABORTED,
          config,
        ),
      ),
    );

    const error = await httpModule.http.get("/products").catch((e) => e);

    expect(httpModule.getApiErrorMessage(error)).toBe(
      "El servidor tardó demasiado en responder. Revisa tu conexión e inténtalo de nuevo.",
    );
  });
});

const UNCERTAIN_WRITE_MESSAGE =
  "El servidor tardó demasiado en responder y no sabemos si se guardó. Revisa los datos antes de volver a intentarlo.";

function timeoutAdapter(config: InternalAxiosRequestConfig) {
  return Promise.reject(
    new AxiosError("timeout of 15000ms exceeded", AxiosError.ECONNABORTED, config),
  );
}

describe("cliente http: timeout de una escritura (I-2)", () => {
  it.each(["post", "put", "patch", "delete"] as const)(
    "%s con timeout: avisa de que no se sabe si se guardó",
    async (method) => {
      adapter.mockImplementation(timeoutAdapter);

      const error = await httpModule.http
        .request({ url: "/inventory-movements/entry", method })
        .catch((e) => e);

      expect(httpModule.getApiErrorMessage(error)).toBe(UNCERTAIN_WRITE_MESSAGE);
    },
  );

  it("una escritura con timeout notifica a los suscriptores una sola vez", async () => {
    adapter.mockImplementation(timeoutAdapter);
    const listener = vi.fn();
    const unsubscribe = httpModule.onUncertainWrite(listener);

    await httpModule.http.post("/inventory-movements/entry", {}).catch(() => null);
    unsubscribe();

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("una lectura con timeout no notifica a los suscriptores", async () => {
    adapter.mockImplementation(timeoutAdapter);
    const listener = vi.fn();
    const unsubscribe = httpModule.onUncertainWrite(listener);

    await httpModule.http.get("/products").catch(() => null);
    unsubscribe();

    expect(listener).not.toHaveBeenCalled();
  });

  it("una escritura que falla con respuesta del servidor no notifica", async () => {
    adapter.mockImplementation((config) =>
      respond(config, 422, { message: "inválido" }),
    );
    const listener = vi.fn();
    const unsubscribe = httpModule.onUncertainWrite(listener);

    await httpModule.http.post("/inventory-movements/entry", {}).catch(() => null);
    unsubscribe();

    expect(listener).not.toHaveBeenCalled();
  });

  it("tras cancelar la suscripción ya no se notifica", async () => {
    adapter.mockImplementation(timeoutAdapter);
    const listener = vi.fn();
    httpModule.onUncertainWrite(listener)();

    await httpModule.http.post("/inventory-movements/entry", {}).catch(() => null);

    expect(listener).not.toHaveBeenCalled();
  });
});

describe("cliente http: escrituras inciertas, alcance (M-B, M-C)", () => {
  function networkAdapter(config: InternalAxiosRequestConfig) {
    return Promise.reject(
      new AxiosError("Network Error", AxiosError.ERR_NETWORK, config),
    );
  }

  it("el timeout del login no dice 'no sabemos si se guardó' ni notifica", async () => {
    adapter.mockImplementation(timeoutAdapter);
    const listener = vi.fn();
    const unsubscribe = httpModule.onUncertainWrite(listener);

    const error = await httpModule.http
      .post("/auth/login", {})
      .catch((e) => e);
    unsubscribe();

    expect(httpModule.getApiErrorMessage(error)).toBe(
      "El servidor tardó demasiado en responder. Revisa tu conexión e inténtalo de nuevo.",
    );
    expect(listener).not.toHaveBeenCalled();
  });

  it.each([
    ["post", "/auth/register"],
    ["patch", "/auth/change-password/user-1"],
    ["patch", "/auth/change-status/user-1"],
  ] as const)(
    "el timeout de %s %s sí es una escritura incierta (guarda datos)",
    async (method, url) => {
      adapter.mockImplementation(timeoutAdapter);
      const listener = vi.fn();
      const unsubscribe = httpModule.onUncertainWrite(listener);

      const error = await httpModule.http
        .request({ url, method, data: {} })
        .catch((e) => e);
      unsubscribe();

      expect(httpModule.getApiErrorMessage(error)).toBe(UNCERTAIN_WRITE_MESSAGE);
      expect(listener).toHaveBeenCalledTimes(1);
    },
  );

  it.each(["/auth/refresh", "/auth/logout"])(
    "el timeout de %s no es una escritura incierta",
    async (url) => {
      adapter.mockImplementation(timeoutAdapter);
      const listener = vi.fn();
      const unsubscribe = httpModule.onUncertainWrite(listener);

      const error = await httpModule.http.post(url, {}).catch((e) => e);
      unsubscribe();

      expect(httpModule.getApiErrorMessage(error)).not.toBe(
        UNCERTAIN_WRITE_MESSAGE,
      );
      expect(listener).not.toHaveBeenCalled();
    },
  );

  it.each(["post", "put", "patch", "delete"] as const)(
    "%s sin respuesta por red caída: incierta y notifica",
    async (method) => {
      adapter.mockImplementation(networkAdapter);
      const listener = vi.fn();
      const unsubscribe = httpModule.onUncertainWrite(listener);

      const error = await httpModule.http
        .request({ url: "/inventory-movements/entry", method })
        .catch((e) => e);
      unsubscribe();

      expect(httpModule.getApiErrorMessage(error)).toBe(UNCERTAIN_WRITE_MESSAGE);
      expect(listener).toHaveBeenCalledTimes(1);
    },
  );

  it("un GET sin conexión conserva el mensaje de red y no notifica", async () => {
    adapter.mockImplementation(networkAdapter);
    const listener = vi.fn();
    const unsubscribe = httpModule.onUncertainWrite(listener);

    const error = await httpModule.http.get("/products").catch((e) => e);
    unsubscribe();

    expect(httpModule.getApiErrorMessage(error)).toBe(
      "No hay conexión con el servidor. Revisa la red e inténtalo de nuevo.",
    );
    expect(listener).not.toHaveBeenCalled();
  });

  it("el login sin conexión conserva el mensaje de red", async () => {
    adapter.mockImplementation(networkAdapter);

    const error = await httpModule.http.post("/auth/login", {}).catch((e) => e);

    expect(httpModule.getApiErrorMessage(error)).toBe(
      "No hay conexión con el servidor. Revisa la red e inténtalo de nuevo.",
    );
  });
});

describe("cliente http: sesión aplicada desde otra pestaña (M-3)", () => {
  it("si otra pestaña ya refrescó, adopta su sesión y limpia el motivo 'expired'", async () => {
    seedSession();
    storeModule.useAuthStore.setState({ endReason: "expired" });
    const newer = {
      state: {
        accessToken: "tab-b-access",
        refreshToken: "tab-b-refresh",
        user: { id: "u1", name: "Ana" },
        sessionUpdatedAt:
          storeModule.useAuthStore.getState().sessionUpdatedAt + 10,
      },
      version: 0,
    };
    adapter.mockImplementation((config) => {
      const auth = String(config.headers?.Authorization ?? "");
      if (auth === "Bearer tab-b-access") {
        return respond(config, 200, { data: "ok" });
      }
      // The other tab rotates the session while this request is in flight.
      localStorage.setItem("fitium-auth", JSON.stringify(newer));
      return respond(config, 401, { message: "expirado" });
    });

    await httpModule.http.get("/products");

    const state = storeModule.useAuthStore.getState();
    expect(state.accessToken).toBe("tab-b-access");
    expect(state.endReason).toBeNull();
    expect(
      adapter.mock.calls.some(([config]) => config.url === "/auth/refresh"),
    ).toBe(false);
  });
});

describe("cliente http: refresh de sesión", () => {
  it("dos 401 simultáneos comparten una sola llamada a /auth/refresh", async () => {
    seedSession();
    adapter.mockImplementation((config) => {
      if (config.url === "/auth/refresh") {
        return respond(config, 200, {
          data: {
            accessToken: "new-access",
            refreshToken: "new-refresh",
            user: { id: "u1", name: "Ana" },
          },
        });
      }

      const auth = String(config.headers?.Authorization ?? "");
      return auth === "Bearer new-access"
        ? respond(config, 200, { data: config.url })
        : respond(config, 401, { message: "expirado" });
    });

    const [first, second] = await Promise.all([
      httpModule.http.get("/products"),
      httpModule.http.get("/categories"),
    ]);

    expect(first.data.data).toBe("/products");
    expect(second.data.data).toBe("/categories");
    expect(
      adapter.mock.calls.filter(([config]) => config.url === "/auth/refresh"),
    ).toHaveLength(1);
    expect(storeModule.useAuthStore.getState().accessToken).toBe("new-access");
  });

  it("refresh rechazado: limpia la sesión con motivo 'expired' y devuelve un error comprensible", async () => {
    seedSession();
    adapter.mockImplementation((config) =>
      config.url === "/auth/refresh"
        ? respond(config, 401, { message: "Refresh token inválido" })
        : respond(config, 401, { message: "expirado" }),
    );

    const error = await httpModule.http.post("/products", {}).catch((e) => e);

    const state = storeModule.useAuthStore.getState();
    expect(state.accessToken).toBeNull();
    expect(state.refreshToken).toBeNull();
    expect(state.endReason).toBe("expired");
    expect(httpModule.isSessionExpiredError(error)).toBe(true);
    expect(httpModule.getApiErrorMessage(error)).toBe(
      "Tu sesión expiró. Inicia sesión de nuevo para continuar.",
    );
  });

  it("dos 401 simultáneos con refresh rechazado: una sola llamada y ambos reciben el error de sesión expirada", async () => {
    seedSession();
    adapter.mockImplementation((config) =>
      config.url === "/auth/refresh"
        ? respond(config, 401, { message: "Refresh token inválido" })
        : respond(config, 401, { message: "expirado" }),
    );

    const results = await Promise.allSettled([
      httpModule.http.get("/products"),
      httpModule.http.get("/categories"),
    ]);

    expect(
      adapter.mock.calls.filter(([config]) => config.url === "/auth/refresh"),
    ).toHaveLength(1);
    for (const result of results) {
      expect(result.status).toBe("rejected");
      if (result.status === "rejected") {
        expect(httpModule.isSessionExpiredError(result.reason)).toBe(true);
      }
    }
    expect(storeModule.useAuthStore.getState().endReason).toBe("expired");
  });

  it("un 401 tardío tras expirar la sesión conserva el motivo 'expired'", async () => {
    seedSession();
    storeModule.useAuthStore.getState().clearSession("expired");
    adapter.mockImplementation((config) =>
      respond(config, 401, { message: "expirado" }),
    );

    await httpModule.http.get("/products").catch(() => undefined);

    expect(storeModule.useAuthStore.getState().endReason).toBe("expired");
  });

  it("un fallo de red en el refresh no cierra la sesión ni marca motivo", async () => {
    seedSession();
    adapter.mockImplementation((config) =>
      config.url === "/auth/refresh"
        ? Promise.reject(
            new AxiosError("Network Error", AxiosError.ERR_NETWORK, config),
          )
        : respond(config, 401, { message: "expirado" }),
    );

    await httpModule.http.get("/products").catch(() => undefined);

    const state = storeModule.useAuthStore.getState();
    expect(state.accessToken).toBe("old-access");
    expect(state.endReason).toBeNull();
  });
});

describe("cliente http: gateway caído en un cobro (M-5)", () => {
  it.each([
    ["/sales/cash", 502],
    ["/sales/installments", 503],
    ["/payments", 504],
  ] as const)(
    "POST %s con %i: no se sabe si se guardó (el backend pudo guardarlo antes de que el proxy se rindiera)",
    async (url, status) => {
      adapter.mockImplementation((config) => respond(config, status, "<html>Bad Gateway</html>"));
      const listener = vi.fn();
      const unsubscribe = httpModule.onUncertainWrite(listener);

      const error = await httpModule.http.post(url, {}).catch((e) => e);
      unsubscribe();

      expect(httpModule.isUncertainWriteError(error)).toBe(true);
      expect(httpModule.getApiErrorMessage(error)).toBe(UNCERTAIN_WRITE_MESSAGE);
      expect(listener).toHaveBeenCalledTimes(1);
    },
  );

  it.each([
    ["post", "/inventory-movements/entry", 503],
    ["post", "/sales/cash", 500],
    ["get", "/sales", 503],
    ["post", "/sales/abc/cancel", 502],
  ] as const)(
    "%s %s con %i sigue siendo una respuesta definitiva",
    async (method, url, status) => {
      adapter.mockImplementation((config) => respond(config, status, {}));

      const error = await httpModule.http.request({ method, url }).catch((e) => e);

      expect(httpModule.isUncertainWriteError(error)).toBe(false);
    },
  );
});

describe("helpers de errores de escritura y conexión", () => {
  it("OFFLINE_MESSAGE es el texto que devuelve getApiErrorMessage sin respuesta", async () => {
    adapter.mockImplementation((config) =>
      Promise.reject(
        new AxiosError("Network Error", AxiosError.ERR_NETWORK, config),
      ),
    );

    const error = await httpModule.http.get("/products").catch((e) => e);

    expect(httpModule.getApiErrorMessage(error)).toBe(httpModule.OFFLINE_MESSAGE);
  });

  it("isUncertainWriteError reconoce una escritura sin respuesta y nada más", async () => {
    adapter.mockImplementation(timeoutAdapter);
    const uncertain = await httpModule.http.post("/products", {}).catch((e) => e);
    const read = await httpModule.http.get("/products").catch((e) => e);

    expect(httpModule.isUncertainWriteError(uncertain)).toBe(true);
    expect(httpModule.isUncertainWriteError(read)).toBe(false);
    expect(httpModule.isUncertainWriteError(new Error("x"))).toBe(false);
    expect(httpModule.isUncertainWriteError(undefined)).toBe(false);
  });
});

describe("password recovery endpoints", () => {
  it.each(["/auth/forgot-password", "/auth/reset-password"])(
    "%s is public: no bearer token and no session refresh",
    async (url) => {
      seedSession();
      adapter.mockImplementation((config) => respond(config, 401, {}));

      await expect(httpModule.http.post(url, {})).rejects.toBeInstanceOf(
        AxiosError,
      );

      expect(adapter).toHaveBeenCalledTimes(1);
      expect(adapter.mock.calls[0][0].headers.Authorization).toBeUndefined();
      expect(storeModule.useAuthStore.getState().accessToken).toBe("old-access");
    },
  );

  it("a timed out forgot-password request is not reported as an uncertain save", async () => {
    adapter.mockImplementation((config) =>
      Promise.reject(
        new AxiosError("timeout", AxiosError.ECONNABORTED, config),
      ),
    );

    const error = await httpModule.http
      .post("/auth/forgot-password", {})
      .catch((failure: unknown) => failure);

    expect(httpModule.isUncertainWriteError(error)).toBe(false);
  });
});
