import { AxiosError } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { http } from "@/shared/api/http";
import { useAuthStore } from "@/features/auth/store/auth.store";

import {
  isInvalidResetTokenError,
  logout,
  requestPasswordReset,
  resetPassword,
} from "./auth.api";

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

describe("requestPasswordReset", () => {
  it("posts the email and returns the server message", async () => {
    const post = vi
      .spyOn(http, "post")
      .mockResolvedValue({ data: { data: { message: "Enviado" } } });

    await expect(requestPasswordReset("ana@fitium.app")).resolves.toEqual({
      message: "Enviado",
    });
    expect(post).toHaveBeenCalledWith("/auth/forgot-password", {
      email: "ana@fitium.app",
    });
  });
});

describe("resetPassword", () => {
  it("posts the token and the new password without touching the session", async () => {
    const post = vi.spyOn(http, "post").mockResolvedValue({ data: {} });

    await resetPassword("token-1", "Nueva123!");

    expect(post).toHaveBeenCalledWith("/auth/reset-password", {
      token: "token-1",
      newPassword: "Nueva123!",
    });
    expect(useAuthStore.getState().accessToken).toBe("access");
  });
});

describe("isInvalidResetTokenError", () => {
  function apiError(code: string) {
    return new AxiosError("failed", "ERR_BAD_REQUEST", undefined, undefined, {
      status: 400,
      data: { code },
    } as never);
  }

  it("recognises the invalid reset token error code", () => {
    expect(
      isInvalidResetTokenError(apiError("AUTH_PASSWORD_RESET_TOKEN_INVALID")),
    ).toBe(true);
  });

  it("rejects other codes and non HTTP errors", () => {
    expect(isInvalidResetTokenError(apiError("VALIDATION_ERROR"))).toBe(false);
    expect(isInvalidResetTokenError(new Error("boom"))).toBe(false);
  });
});
