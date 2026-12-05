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

function emitStorageFromOtherTab(snapshot: {
  accessToken: string | null;
  refreshToken: string | null;
  user: { id: string; name: string } | null;
  sessionUpdatedAt: number;
}) {
  const newValue = JSON.stringify({ state: snapshot, version: 0 });
  window.dispatchEvent(
    new StorageEvent("storage", { key: "fitium-auth", newValue }),
  );
}

const noSession = { accessToken: null, refreshToken: null, user: null };

describe("auth.store: sincronización entre pestañas del motivo de cierre (M-3)", () => {
  it("una sesión nueva iniciada en otra pestaña limpia el motivo 'expired'", () => {
    useAuthStore.getState().setSession(session);
    useAuthStore.getState().clearSession("expired");
    const t = useAuthStore.getState().sessionUpdatedAt;

    emitStorageFromOtherTab({
      ...session,
      accessToken: "access-b",
      sessionUpdatedAt: t + 10,
    });

    expect(useAuthStore.getState().accessToken).toBe("access-b");
    expect(useAuthStore.getState().endReason).toBeNull();
  });

  it("expira en A, inicia sesión en B y cierra sesión a mano en B: A no muestra 'expirada'", () => {
    useAuthStore.getState().setSession(session);
    useAuthStore.getState().clearSession("expired");
    const t = useAuthStore.getState().sessionUpdatedAt;

    emitStorageFromOtherTab({ ...session, sessionUpdatedAt: t + 10 });
    emitStorageFromOtherTab({ ...noSession, sessionUpdatedAt: t + 20 });

    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(useAuthStore.getState().endReason).toBeNull();
  });

  it("un cierre manual en otra pestaña con sesión activa aquí deja el motivo en null", () => {
    useAuthStore.getState().setSession(session);
    const t = useAuthStore.getState().sessionUpdatedAt;

    emitStorageFromOtherTab({ ...noSession, sessionUpdatedAt: t + 10 });

    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(useAuthStore.getState().endReason).toBeNull();
  });

  it("un cierre vacío de otra pestaña (401 atrasado) cuando aquí ya expiró conserva el aviso", () => {
    useAuthStore.getState().setSession(session);
    useAuthStore.getState().clearSession("expired");
    const t = useAuthStore.getState().sessionUpdatedAt;

    emitStorageFromOtherTab({ ...noSession, sessionUpdatedAt: t + 10 });

    expect(useAuthStore.getState().endReason).toBe("expired");
    expect(useAuthStore.getState().sessionUpdatedAt).toBe(t + 10);
  });

  it("un evento atrasado de otra pestaña no cambia el motivo", () => {
    useAuthStore.getState().setSession(session);
    useAuthStore.getState().clearSession("expired");
    const t = useAuthStore.getState().sessionUpdatedAt;

    emitStorageFromOtherTab({ ...session, sessionUpdatedAt: t - 1 });

    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(useAuthStore.getState().endReason).toBe("expired");
  });
});
