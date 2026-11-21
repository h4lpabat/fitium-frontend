import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type AuthUser = {
  id: string;
  name: string;
};

export type AuthSession = {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
};

export type AuthSnapshot = {
  accessToken: string | null;
  refreshToken: string | null;
  user: AuthUser | null;
  sessionUpdatedAt: number;
};

/**
 * Motivo por el que terminó la última sesión. Solo vive en memoria (no se
 * persiste) y se limpia al iniciar sesión. `null` = cierre voluntario o sin
 * motivo conocido.
 */
export type SessionEndReason = "expired";

type AuthState = AuthSnapshot & {
  endReason: SessionEndReason | null;
  setSession: (session: AuthSession) => void;
  clearSession: (reason?: SessionEndReason | null) => void;
  isAuthenticated: () => boolean;
};

const AUTH_STORAGE_KEY = "fitium-auth";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseUser(value: unknown): AuthUser | null {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    typeof value.name !== "string"
  ) {
    return null;
  }

  return { id: value.id, name: value.name };
}

function parsePersistedAuthState(raw: string | null): AuthSnapshot | null {
  if (!raw) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(raw);

    if (!isRecord(parsed)) {
      return null;
    }

    const state = isRecord(parsed.state) ? parsed.state : parsed;

    return {
      accessToken:
        typeof state.accessToken === "string" ? state.accessToken : null,
      refreshToken:
        typeof state.refreshToken === "string" ? state.refreshToken : null,
      user: parseUser(state.user),
      sessionUpdatedAt:
        typeof state.sessionUpdatedAt === "number" &&
        Number.isFinite(state.sessionUpdatedAt)
          ? state.sessionUpdatedAt
          : 0,
    };
  } catch {
    return null;
  }
}

function readStoredAuthSnapshot(): AuthSnapshot | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return parsePersistedAuthState(
      window.localStorage.getItem(AUTH_STORAGE_KEY),
    );
  } catch {
    return null;
  }
}

function sameAuthSnapshot(first: AuthSnapshot, second: AuthSnapshot) {
  return (
    first.accessToken === second.accessToken &&
    first.refreshToken === second.refreshToken &&
    first.user?.id === second.user?.id &&
    first.user?.name === second.user?.name
  );
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      sessionUpdatedAt: 0,
      endReason: null,
      setSession: (session) =>
        set((state) => ({
          ...session,
          endReason: null,
          sessionUpdatedAt: Math.max(
            Date.now(),
            state.sessionUpdatedAt + 1,
          ),
        })),
      clearSession: (reason = null) =>
        set((state) => ({
          accessToken: null,
          refreshToken: null,
          user: null,
          endReason: reason,
          sessionUpdatedAt: Math.max(
            Date.now(),
            state.sessionUpdatedAt + 1,
          ),
        })),
      isAuthenticated: () => Boolean(get().accessToken && get().refreshToken),
    }),
    {
      name: AUTH_STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        user: state.user,
        sessionUpdatedAt: state.sessionUpdatedAt,
      }),
    },
  ),
);

/**
 * Devuelve la sesión más reciente. `localStorage` es la fuente compartida entre
 * pestañas; el store en memoria puede ir un evento `storage` por detrás.
 */
export function getLatestAuthSnapshot(): AuthSnapshot {
  const stored = readStoredAuthSnapshot();
  const state = useAuthStore.getState();

  if (stored && stored.sessionUpdatedAt >= state.sessionUpdatedAt) {
    return stored;
  }

  return {
    accessToken: state.accessToken,
    refreshToken: state.refreshToken,
    user: state.user,
    sessionUpdatedAt: state.sessionUpdatedAt,
  };
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key !== null && event.key !== AUTH_STORAGE_KEY) {
      return;
    }

    if (event.newValue === null) {
      useAuthStore.getState().clearSession();
      return;
    }

    const stored = parsePersistedAuthState(event.newValue);

    if (!stored) {
      return;
    }

    const current = useAuthStore.getState();

    // Ignora eventos atrasados: una pestaña con una sesión más nueva ya ganó.
    if (stored.sessionUpdatedAt <= current.sessionUpdatedAt) {
      return;
    }

    // Mismo estado que aquí (p. ej. sesión vacía por un 401 atrasado en otra
    // pestaña): no cambia nada para el usuario, así que se conserva el aviso
    // "sesión expirada" que ya se muestra aquí. Un cambio real (login, logout
    // manual o refresh) cae en la rama siguiente y sí limpia el motivo (M-3).
    if (sameAuthSnapshot(stored, current)) {
      useAuthStore.setState({
        sessionUpdatedAt: stored.sessionUpdatedAt,
      });

      return;
    }

    useAuthStore.setState({ ...stored, endReason: null });
  });
}
