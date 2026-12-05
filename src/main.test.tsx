import { QueryClient } from "@tanstack/react-query";
import axios, { AxiosError, type AxiosAdapter } from "axios";
import { beforeAll, describe, expect, it, vi } from "vitest";

// main.tsx monta la app en #root al importarse: se sustituye el render real.
vi.mock("react-dom/client", () => ({
  createRoot: () => ({ render: vi.fn() }),
}));
vi.mock("@/app/App", () => ({ default: () => null }));

const adapter = vi.fn<AxiosAdapter>();

let httpModule: typeof import("@/shared/api/http");

beforeAll(async () => {
  // axios.create copia los defaults: el adaptador debe instalarse antes.
  axios.defaults.adapter = adapter;
  httpModule = await import("@/shared/api/http");
  await import("./main");
});

describe("main: escritura con timeout (I-2)", () => {
  it("invalida todas las consultas para mostrar el estado real", async () => {
    const invalidate = vi.spyOn(QueryClient.prototype, "invalidateQueries");
    adapter.mockImplementation((config) =>
      Promise.reject(
        new AxiosError("timeout", AxiosError.ECONNABORTED, config),
      ),
    );

    await httpModule.http.post("/inventory-movements/entry", {}).catch(() => null);

    expect(invalidate).toHaveBeenCalledTimes(1);
    expect(invalidate).toHaveBeenCalledWith();
  });

  it("una lectura con timeout no invalida nada", async () => {
    const invalidate = vi.spyOn(QueryClient.prototype, "invalidateQueries");
    adapter.mockImplementation((config) =>
      Promise.reject(
        new AxiosError("timeout", AxiosError.ECONNABORTED, config),
      ),
    );

    await httpModule.http.get("/products").catch(() => null);

    expect(invalidate).not.toHaveBeenCalled();
  });
});

describe("main: auth session bridge", () => {
  it("registers the auth store so requests carry its access token", async () => {
    const { useAuthStore } = await import("@/features/auth/store/auth.store");
    useAuthStore.getState().setSession({
      accessToken: "main-access",
      refreshToken: "main-refresh",
      user: { id: "u1", name: "Ana" },
    });
    adapter.mockImplementation((config) =>
      Promise.resolve({
        data: { data: "ok" },
        status: 200,
        statusText: "200",
        headers: {},
        config,
      }),
    );

    await httpModule.http.get("/products");

    const lastRequest = adapter.mock.calls.at(-1)?.[0];
    expect(lastRequest?.headers?.Authorization).toBe("Bearer main-access");
    useAuthStore.getState().clearSession();
  });
});
