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
