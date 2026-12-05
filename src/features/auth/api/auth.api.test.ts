import { AxiosError } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { http } from "@/shared/api/http";
import { useAuthStore } from "@/features/auth/store/auth.store";

import { logout } from "./auth.api";

beforeEach(() => {
  localStorage.clear();
  useAuthStore.getState().setSession({
    accessToken: "access",
    refreshToken: "refresh",
    user: { id: "u1", name: "Ana" },
  });
});

describe("logout", () => {
  it("limpia la sesión local cuando el servidor responde bien", async () => {
    vi.spyOn(http, "post").mockResolvedValue({ data: {} });

    await logout();

    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(useAuthStore.getState().refreshToken).toBeNull();
  });

  it("limpia la sesión local aunque la petición falle, y propaga el error", async () => {
    const error = new AxiosError("timeout", AxiosError.ECONNABORTED);
    vi.spyOn(http, "post").mockRejectedValue(error);

    await expect(logout()).rejects.toBe(error);

    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(useAuthStore.getState().refreshToken).toBeNull();
    expect(useAuthStore.getState().user).toBeNull();
  });

  it("un cierre voluntario no deja el motivo 'sesión expirada'", async () => {
    vi.spyOn(http, "post").mockImplementation(async () => {
      useAuthStore.getState().clearSession("expired");
      throw new Error("refresh rechazado");
    });

    await logout().catch(() => undefined);

    expect(useAuthStore.getState().endReason).toBeNull();
  });
});
