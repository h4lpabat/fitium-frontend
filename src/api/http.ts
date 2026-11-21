import axios, {
  type AxiosError,
  type InternalAxiosRequestConfig,
} from "axios";

import {
  getLatestAuthSnapshot,
  useAuthStore,
  type AuthSession,
  type AuthSnapshot,
} from "@/store/auth.store";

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

export function getApiErrorMessage(
  error: unknown,
  fallback = "No se pudo completar la operación. Inténtalo de nuevo.",
): string {
  if (axios.isAxiosError<ApiResponse<unknown>>(error)) {
    const message = error.response?.data?.message;

    if (typeof message === "string" && message.trim()) {
      return message;
    }

    // Los errores de red y de timeout no traen una respuesta del backend.
    // No se debe filtrar el mensaje técnico de axios ("Network Error").
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      return "El servidor tardó demasiado en responder. Inténtalo de nuevo.";
    }

    if (!error.response) {
      return "No hay conexión con el servidor. Revisa la red e inténtalo de nuevo.";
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
  headers: { "Content-Type": "application/json" },
});

const refreshClient = axios.create({
  baseURL,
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
    useAuthStore.getState().clearSession();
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
      useAuthStore.getState().clearSession();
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
      useAuthStore.getState().clearSession();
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
