import { configureSessionBridge } from "@/shared/api/http";
import {
  getLatestAuthSnapshot,
  useAuthStore,
} from "@/features/auth/store/auth.store";
import type {
  AuthSession,
  AuthSnapshot,
} from "@/features/auth/types/auth-session.type";

/** Applies a session another tab already stored, unless it is older than ours. */
function adoptAuthSnapshot(snapshot: AuthSnapshot) {
  const current = useAuthStore.getState();

  if (snapshot.sessionUpdatedAt < current.sessionUpdatedAt) {
    return;
  }

  if (
    current.accessToken === snapshot.accessToken &&
    current.refreshToken === snapshot.refreshToken &&
    current.user?.id === snapshot.user?.id &&
    current.user?.name === snapshot.user?.name
  ) {
    if (snapshot.sessionUpdatedAt > current.sessionUpdatedAt) {
      useAuthStore.setState({
        sessionUpdatedAt: snapshot.sessionUpdatedAt,
      });
    }

    return;
  }

  useAuthStore.setState({
    accessToken: snapshot.accessToken,
    refreshToken: snapshot.refreshToken,
    user: snapshot.user,
    sessionUpdatedAt: snapshot.sessionUpdatedAt,
    // The session comes from another tab: the reason of a previous sign-out
    // no longer applies (M-3).
    endReason: null,
  });
}

/**
 * Connects the shared http client to the auth store (tokens, refresh and
 * session end). Call once at startup. Returns the unregister function.
 */
export function registerAuthSessionBridge(): () => void {
  return configureSessionBridge<AuthSnapshot, AuthSession>({
    readLatestSession: getLatestAuthSnapshot,
    adoptLatestSession: adoptAuthSnapshot,
    storeRefreshedSession: (session) => {
      useAuthStore.getState().setSession(session);
    },
    clearSessionKeepingReason: () => {
      const { clearSession, endReason } = useAuthStore.getState();
      clearSession(endReason);
    },
    expireSession: () => {
      useAuthStore.getState().clearSession("expired");
    },
  });
}
