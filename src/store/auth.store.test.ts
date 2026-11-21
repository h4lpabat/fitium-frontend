import { beforeEach, describe, expect, it } from "vitest";

import { useAuthStore } from "./auth.store";

const session = {
  accessToken: "access",
  refreshToken: "refresh",
  user: { id: "u1", name: "Ana" },
};

beforeEach(() => {
  localStorage.clear();
  useAuthStore.setState({
    accessToken: null,
    refreshToken: null,
    user: null,
    sessionUpdatedAt: 0,
    endReason: null,
  });
});

describe("auth.store: motivo de cierre de sesión", () => {
  it("clearSession('expired') guarda el motivo", () => {
    useAuthStore.getState().setSession(session);
    useAuthStore.getState().clearSession("expired");

    expect(useAuthStore.getState().endReason).toBe("expired");
    expect(useAuthStore.getState().accessToken).toBeNull();
  });

  it("clearSession() sin motivo (cierre voluntario) deja el motivo en null", () => {
    useAuthStore.getState().setSession(session);
    useAuthStore.getState().clearSession("expired");
    useAuthStore.getState().setSession(session);
    useAuthStore.getState().clearSession();

    expect(useAuthStore.getState().endReason).toBeNull();
  });

  it("iniciar sesión limpia el motivo", () => {
    useAuthStore.getState().clearSession("expired");
    useAuthStore.getState().setSession(session);

    expect(useAuthStore.getState().endReason).toBeNull();
  });

  it("el motivo no se persiste en localStorage", () => {
    useAuthStore.getState().setSession(session);
    useAuthStore.getState().clearSession("expired");

    const raw = localStorage.getItem("fitium-auth") ?? "";
    expect(raw).not.toContain("endReason");
  });
});
