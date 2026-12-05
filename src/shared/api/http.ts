import axios, {
  type AxiosError,
  type InternalAxiosRequestConfig,
} from "axios";

import {
  getLatestAuthSnapshot,
  useAuthStore,
  type AuthSession,
  type AuthSnapshot,
} from "@/features/auth/store/auth.store";

export type ApiResponse<T> = {
  success: boolean;
  statusCode: number;
  code: string;
  message: string;
  data: T;
  timestamp: string;
  path: string;
};

const baseURL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

/** Tiempo máximo de espera por petición. Evita que la UI quede colgada. */
export const HTTP_TIMEOUT_MS = 15_000;

export const SESSION_EXPIRED_MESSAGE =
  "Tu sesión expiró. Inicia sesión de nuevo para continuar.";

/**
 * Se rechaza con este error cuando el refresh es rechazado por el servidor y la
 * sesión local se cierra. Permite a la UI distinguir "sesión expirada" de un
 * error de la operación (p. ej. para no mostrar un toast de error).
 */
export class SessionExpiredError extends Error {
  readonly cause: unknown;

  constructor(cause?: unknown) {
    super(SESSION_EXPIRED_MESSAGE);
    this.name = "SessionExpiredError";
    this.cause = cause;
  }
}

export function isSessionExpiredError(
  error: unknown,
): error is SessionExpiredError {
  return error instanceof SessionExpiredError;
}

const PUBLIC_AUTH_ENDPOINTS = [
  "/auth/login",
  "/auth/register",
  "/auth/refresh",
] as const;

function isPublicAuthEndpoint(url?: string) {
  return Boolean(
    url && PUBLIC_AUTH_ENDPOINTS.some((endpoint) => url.includes(endpoint)),
  );
}

// Login, refresh y logout solo gestionan la sesión: un fallo ahí nunca es
// "no sabemos si se guardó". El resto de /auth/* (register, change-password,
// change-status…) sí guarda datos y se trata como cualquier otra escritura.
const SESSION_AUTH_ENDPOINTS = [
  "/auth/login",
  "/auth/refresh",
  "/auth/logout",
] as const;

function isSessionAuthEndpoint(url?: string) {
  const path = url?.split(/[?#]/)[0];

  return Boolean(
    path &&
      SESSION_AUTH_ENDPOINTS.some(
        (endpoint) => path === endpoint || path.endsWith(endpoint),
      ),
  );
}

export const UNCERTAIN_WRITE_MESSAGE =
  "El servidor tardó demasiado en responder y no sabemos si se guardó. Revisa los datos antes de volver a intentarlo.";

const WRITE_METHODS = new Set(["post", "put", "patch", "delete"]);

function isTimeoutError(error: AxiosError): boolean {
  return error.code === "ECONNABORTED" || error.code === "ETIMEDOUT";
}

/**
 * Una escritura que falló sin respuesta (timeout o conexión caída tras
 * enviar) pudo haberse guardado en el servidor: reintentarla a ciegas puede
 * duplicar datos (p. ej. una entrada de inventario).
 */
function isUncertainAxiosWrite(error: AxiosError): boolean {
  const method = error.config?.method?.toLowerCase();

  return Boolean(
    !error.response &&
      method &&
      WRITE_METHODS.has(method) &&
      !isSessionAuthEndpoint(error.config?.url) &&
      (isTimeoutError(error) || error.code === "ERR_NETWORK"),
  );
}

/** `true` si el error es una escritura que pudo guardarse sin que lo supiéramos. */
export function isUncertainWriteError(error: unknown): boolean {
  return axios.isAxiosError(error) && isUncertainAxiosWrite(error);
}

/** Texto cuando no hay respuesta del servidor (sin red o servidor caído). */
export const OFFLINE_MESSAGE =
  "No hay conexión con el servidor. Revisa la red e inténtalo de nuevo.";

type UncertainWriteListener = () => void;

const uncertainWriteListeners = new Set<UncertainWriteListener>();

/**
 * Suscribe a las escrituras que expiraron sin saber si se guardaron (p. ej.
 * para refrescar la caché de consultas). Devuelve la función para cancelar.
 */
export function onUncertainWrite(listener: UncertainWriteListener): () => void {
  uncertainWriteListeners.add(listener);

  return () => {
    uncertainWriteListeners.delete(listener);
  };
}

function notifyUncertainWrite() {
  for (const listener of [...uncertainWriteListeners]) {
    try {
      listener();
    } catch (listenerError) {
      // Un suscriptor que falla no debe ocultar el error original al llamador.
      console.error(listenerError);
    }
  }
}

export function getApiErrorMessage(
  error: unknown,
  fallback = "No se pudo completar la operación. Inténtalo de nuevo.",
): string {
  if (axios.isAxiosError<ApiResponse<unknown>>(error)) {
    const message = error.response?.data?.message;

    if (typeof message === "string" && message.trim()) {
      return message;
    }

    if (isUncertainAxiosWrite(error)) {
      return UNCERTAIN_WRITE_MESSAGE;
    }

    // Los errores de red y de timeout no traen una respuesta del backend.
    // No se debe filtrar el mensaje técnico de axios ("Network Error").
    if (isTimeoutError(error)) {
      return "El servidor tardó demasiado en responder. Revisa tu conexión e inténtalo de nuevo.";
    }

    if (!error.response) {
      return OFFLINE_MESSAGE;
    }

    return fallback;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

export const http = axios.create({
  baseURL,
  timeout: HTTP_TIMEOUT_MS,
  headers: { "Content-Type": "application/json" },
});

const refreshClient = axios.create({
  baseURL,
  timeout: HTTP_TIMEOUT_MS,
  headers: { "Content-Type": "application/json" },
});

type RetryableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
  _authRefreshToken?: string | null;
};

const REFRESH_LOCK_NAME = "fitium-auth-refresh";

let refreshPromise: Promise<string> | null = null;

function applyAuthSnapshot(snapshot: AuthSnapshot) {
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
    // La sesión viene de otra pestaña: el motivo de un cierre anterior ya no
    // aplica (M-3).
    endReason: null,
  });
}

http.interceptors.request.use((config) => {
  const requestConfig = config as RetryableRequestConfig;
  const { accessToken, refreshToken } = getLatestAuthSnapshot();

  if (accessToken && !isPublicAuthEndpoint(config.url)) {
    config.headers.set("Authorization", `Bearer ${accessToken}`);
    requestConfig._authRefreshToken = refreshToken;
  } else {
    requestConfig._authRefreshToken = null;
  }

  return config;
});

function isTerminalRefreshError(error: unknown): boolean {
  if (!axios.isAxiosError(error)) {
    return false;
  }

  const status = error.response?.status;

  return status === 400 || status === 401 || status === 403;
}

/**
 * Limpia la sesión local sin inventar un motivo: si ya estaba marcada como
 * expirada (p. ej. un 401 tardío después de un refresh rechazado), lo conserva.
 */
function clearSessionKeepingReason() {
  const { clearSession, endReason } = useAuthStore.getState();
  clearSession(endReason);
}

async function withRefreshLock<T>(callback: () => Promise<T>): Promise<T> {
  // Web Locks serializa el refresh entre pestañas del mismo origen. Sin esto,
  // dos pestañas pueden rotar el mismo refresh token y activar la detección
  // de reutilización del backend, que revoca todas las sesiones.
  if (typeof navigator !== "undefined" && navigator.locks) {
    return navigator.locks.request(REFRESH_LOCK_NAME, () => callback());
  }

  return callback();
}

async function refreshSession(
  failedRefreshToken: string | null,
): Promise<string> {
  const snapshot = getLatestAuthSnapshot();

  // Si el refresh token ya cambió, otra pestaña refrescó mientras esta
  // petición estaba en vuelo. Usa su access token en lugar de rotar de nuevo.
  if (
    failedRefreshToken &&
    snapshot.refreshToken &&
    snapshot.refreshToken !== failedRefreshToken &&
    snapshot.accessToken
  ) {
    applyAuthSnapshot(snapshot);
    return snapshot.accessToken;
  }

  if (!snapshot.refreshToken) {
    clearSessionKeepingReason();
    throw new Error("No hay un refresh token disponible.");
  }

  try {
    const response = await refreshClient.post<ApiResponse<AuthSession>>(
      "/auth/refresh",
      { refreshToken: snapshot.refreshToken },
    );

    const session = response.data.data;
    useAuthStore.getState().setSession(session);

    return session.accessToken;
  } catch (error) {
    // 400/401/403 son errores terminales (token inválido, expirado, revocado
    // o reutilizado). Un fallo de red o un 5xx no debe cerrar la sesión.
    if (isTerminalRefreshError(error)) {
      useAuthStore.getState().clearSession("expired");
      throw new SessionExpiredError(error);
    }

    throw error;
  }
}

async function requestNewAccessToken(failedRefreshToken: string | null) {
  if (!refreshPromise) {
    refreshPromise = withRefreshLock(() =>
      refreshSession(failedRefreshToken),
    ).finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
}

http.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiResponse<unknown>>) => {
    const originalRequest = error.config as
      | RetryableRequestConfig
      | undefined;

    if (axios.isAxiosError(error) && isUncertainWriteError(error)) {
      notifyUncertainWrite();
    }

    if (
      !originalRequest ||
      error.response?.status !== 401 ||
      originalRequest._retry ||
      isPublicAuthEndpoint(originalRequest.url)
    ) {
      return Promise.reject(error);
    }

    const snapshot = getLatestAuthSnapshot();

    if (!snapshot.refreshToken) {
      clearSessionKeepingReason();
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    const accessToken = await requestNewAccessToken(
      originalRequest._authRefreshToken ?? null,
    );

    originalRequest.headers.set("Authorization", `Bearer ${accessToken}`);

    return await http(originalRequest);
  },
);
