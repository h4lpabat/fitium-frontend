import axios, {
  type AxiosError,
  type InternalAxiosRequestConfig,
} from "axios";

import { resolveApiBaseUrl } from "./api-base-url";

export type ApiResponse<T> = {
  success: boolean;
  statusCode: number;
  code: string;
  message: string;
  data: T;
  timestamp: string;
  path: string;
};

const baseURL = resolveApiBaseUrl({
  configuredUrl: import.meta.env.VITE_API_URL,
  isDevelopment: import.meta.env.DEV,
  pageHostname: window.location.hostname,
});

/** Maximum wait per request, so the UI never hangs. */
export const HTTP_TIMEOUT_MS = 15_000;

export const SESSION_EXPIRED_MESSAGE =
  "Tu sesión expiró. Inicia sesión de nuevo para continuar.";

/**
 * Rejected with this error when the server rejects the refresh and the local
 * session is closed. Lets the UI tell "session expired" apart from an
 * operation error (e.g. to skip an error toast).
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
  "/auth/forgot-password",
  "/auth/reset-password",
] as const;

function isPublicAuthEndpoint(url?: string) {
  return Boolean(
    url && PUBLIC_AUTH_ENDPOINTS.some((endpoint) => url.includes(endpoint)),
  );
}

// Login, refresh and logout only manage the session, and forgot-password only
// asks for an email: a failure there is never "we do not know whether it was
// saved". The rest of /auth/* (register, change-password, reset-password...)
// does save data and is treated like any other write.
const NON_SAVING_AUTH_ENDPOINTS = [
  "/auth/login",
  "/auth/refresh",
  "/auth/logout",
  "/auth/forgot-password",
] as const;

function isNonSavingAuthEndpoint(url?: string) {
  const path = url?.split(/[?#]/)[0];

  return Boolean(
    path &&
      NON_SAVING_AUTH_ENDPOINTS.some(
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

/** Gateway answers: the proxy gave up, the backend may have committed. */
const GATEWAY_FAILURE_STATUSES = new Set([502, 503, 504]);

/**
 * Money writes whose gateway failure is treated as uncertain (they carry an
 * idempotency key, so the caller can re-send them safely). Other writes keep
 * a gateway failure as a definite error.
 */
const GATEWAY_UNCERTAIN_WRITE_PATHS = ["/sales/cash", "/sales/installments", "/payments"];

function isGatewayUncertainWrite(error: AxiosError, method: string): boolean {
  const path = error.config?.url?.split(/[?#]/)[0];
  const status = error.response?.status;

  return Boolean(
    method === "post" &&
      status !== undefined &&
      GATEWAY_FAILURE_STATUSES.has(status) &&
      path &&
      GATEWAY_UNCERTAIN_WRITE_PATHS.some(
        (uncertainPath) => path === uncertainPath || path.endsWith(uncertainPath),
      ),
  );
}

/**
 * A write that failed without a response (timeout or connection lost after
 * sending) may have been saved on the server: retrying it blindly can
 * duplicate data (e.g. an inventory entry). So may a sale or a payment that a
 * gateway answered with 502, 503 or 504.
 */
function isUncertainAxiosWrite(error: AxiosError): boolean {
  const method = error.config?.method?.toLowerCase();

  if (!method || !WRITE_METHODS.has(method) || isNonSavingAuthEndpoint(error.config?.url)) {
    return false;
  }

  if (error.response) {
    return isGatewayUncertainWrite(error, method);
  }

  return isTimeoutError(error) || error.code === "ERR_NETWORK";
}

/** `true` if the error is a write that may have been saved without us knowing. */
export function isUncertainWriteError(error: unknown): boolean {
  return axios.isAxiosError(error) && isUncertainAxiosWrite(error);
}

/** Text shown when the server does not answer (no network or server down). */
export const OFFLINE_MESSAGE =
  "No hay conexión con el servidor. Revisa la red e inténtalo de nuevo.";

type UncertainWriteListener = () => void;

const uncertainWriteListeners = new Set<UncertainWriteListener>();

/**
 * Subscribes to writes that timed out without knowing whether they were saved
 * (e.g. to refresh the query cache). Returns the unsubscribe function.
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
      // A failing subscriber must not hide the original error from the caller.
      console.error(listenerError);
    }
  }
}

export function getApiErrorMessage(
  error: unknown,
  fallback = "No se pudo completar la operación. Inténtalo de nuevo.",
): string {
  if (axios.isAxiosError<ApiResponse<unknown>>(error)) {
    // First: a gateway page may carry a message that hides the uncertainty.
    if (isUncertainAxiosWrite(error)) {
      return UNCERTAIN_WRITE_MESSAGE;
    }

    const message = error.response?.data?.message;

    if (typeof message === "string" && message.trim()) {
      return message;
    }

    // Network and timeout errors carry no backend response. Axios's technical
    // message ("Network Error") must not leak to the user.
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

/** The tokens the http client needs from the current session. */
export type SessionTokens = {
  readonly accessToken: string | null;
  readonly refreshToken: string | null;
};

/** The minimum shape of the session returned by `/auth/refresh`. */
export type RefreshedSession = {
  readonly accessToken: string;
};

/**
 * Connects the http client to whoever owns the session (the auth feature).
 * `shared/api` never imports a feature: the owner registers itself instead.
 */
export type SessionBridge<
  TSnapshot extends SessionTokens,
  TSession extends RefreshedSession,
> = {
  /** Latest session, also across tabs. Read before every request and refresh. */
  readLatestSession: () => TSnapshot;
  /** Another tab already refreshed: adopt that exact snapshot locally. */
  adoptLatestSession: (snapshot: TSnapshot) => void;
  /** Persists the session returned by `/auth/refresh`. */
  storeRefreshedSession: (session: TSession) => void;
  /** Clears the local session without inventing a reason (keeps the current one). */
  clearSessionKeepingReason: () => void;
  /** Clears the local session marking it as expired. */
  expireSession: () => void;
};

type ReadSession = {
  tokens: SessionTokens;
  adopt: () => void;
};

/** Type-erased bridge: closures keep each snapshot paired with its owner's types. */
type RegisteredSessionBridge = {
  readSession: () => ReadSession;
  requestRefreshedAccessToken: (refreshToken: string) => Promise<string>;
  clearSessionKeepingReason: () => void;
  expireSession: () => void;
};

let registeredSessionBridge: RegisteredSessionBridge | null = null;

const EMPTY_SESSION: ReadSession = {
  tokens: { accessToken: null, refreshToken: null },
  adopt: () => {},
};

/**
 * Registers the session owner. Without a bridge the client behaves as signed
 * out: no Authorization header and no refresh. Returns the unregister function.
 */
export function configureSessionBridge<
  TSnapshot extends SessionTokens,
  TSession extends RefreshedSession,
>(bridge: SessionBridge<TSnapshot, TSession>): () => void {
  const registration: RegisteredSessionBridge = {
    readSession: () => {
      const snapshot = bridge.readLatestSession();

      return {
        tokens: snapshot,
        adopt: () => bridge.adoptLatestSession(snapshot),
      };
    },
    requestRefreshedAccessToken: async (refreshToken) => {
      const response = await refreshClient.post<ApiResponse<TSession>>(
        "/auth/refresh",
        { refreshToken },
      );

      const session = response.data.data;
      bridge.storeRefreshedSession(session);

      return session.accessToken;
    },
    clearSessionKeepingReason: () => bridge.clearSessionKeepingReason(),
    expireSession: () => bridge.expireSession(),
  };

  registeredSessionBridge = registration;

  return () => {
    if (registeredSessionBridge === registration) {
      registeredSessionBridge = null;
    }
  };
}

function readLatestSession(): ReadSession {
  return registeredSessionBridge?.readSession() ?? EMPTY_SESSION;
}

http.interceptors.request.use((config) => {
  const requestConfig = config as RetryableRequestConfig;
  const { accessToken, refreshToken } = readLatestSession().tokens;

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
 * Clears the local session without inventing a reason: if it was already
 * marked as expired (e.g. a late 401 after a rejected refresh), that is kept.
 */
function clearSessionKeepingReason() {
  registeredSessionBridge?.clearSessionKeepingReason();
}

async function withRefreshLock<T>(callback: () => Promise<T>): Promise<T> {
  // Web Locks serializes the refresh across same-origin tabs. Without it, two
  // tabs can rotate the same refresh token and trigger the backend's reuse
  // detection, which closes this device's session.
  if (typeof navigator !== "undefined" && navigator.locks) {
    return navigator.locks.request(REFRESH_LOCK_NAME, () => callback());
  }

  return callback();
}

async function refreshSession(
  failedRefreshToken: string | null,
): Promise<string> {
  const latestSession = readLatestSession();
  const snapshot = latestSession.tokens;

  // If the refresh token already changed, another tab refreshed while this
  // request was in flight. Use its access token instead of rotating again.
  if (
    failedRefreshToken &&
    snapshot.refreshToken &&
    snapshot.refreshToken !== failedRefreshToken &&
    snapshot.accessToken
  ) {
    latestSession.adopt();
    return snapshot.accessToken;
  }

  const sessionBridge = registeredSessionBridge;

  if (!snapshot.refreshToken || !sessionBridge) {
    clearSessionKeepingReason();
    throw new Error("No hay un refresh token disponible.");
  }

  try {
    return await sessionBridge.requestRefreshedAccessToken(
      snapshot.refreshToken,
    );
  } catch (error) {
    // 400/401/403 are terminal (token invalid, expired, revoked or reused).
    // A network failure or a 5xx must not close the session.
    if (isTerminalRefreshError(error)) {
      sessionBridge.expireSession();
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

    const snapshot = readLatestSession().tokens;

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
