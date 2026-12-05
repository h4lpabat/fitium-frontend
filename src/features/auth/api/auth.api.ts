import { getApiErrorMessage, http, type ApiResponse } from "@/shared/api/http";
import { useAuthStore } from "@/features/auth/store/auth.store";
import type {
  AuthSession,
  AuthUser,
} from "@/features/auth/types/auth-session.type";

export type Login = AuthSession;

export type User = AuthUser;

export async function login(email: string, password: string): Promise<Login> {
  const response = await http.post<ApiResponse<Login>>("/auth/login", {
    email,
    password,
  });

  const session = response.data.data;
  useAuthStore.getState().setSession(session);

  return session;
}

/**
 * Revoca la sesión en el servidor y SIEMPRE limpia la sesión local, aunque la
 * petición falle o expire (timeout). El error se propaga para que la UI pueda
 * avisar de que el servidor no confirmó la revocación.
 */
export async function logout(): Promise<void> {
  try {
    await http.post<ApiResponse<void>>("/auth/logout");
  } finally {
    // Cierre voluntario: sin motivo, aunque un refresh fallido durante la
    // petición haya marcado la sesión como expirada.
    useAuthStore.getState().clearSession(null);
  }
}

export async function changePassword(
  id: string,
  currentPassword: string,
  newPassword: string,
): Promise<null> {
  const response = await http.patch<ApiResponse<null>>(
    `/auth/change-password/${id}`,
    {
      currentPassword,
      newPassword,
    },
  );

  return response.data.data;
}

export async function findUserById(id: string): Promise<null> {
  const response = await http.get<ApiResponse<null>>(`/auth/${id}`);

  return response.data.data;
}

export function getLoginErrorMessage(
  error: unknown,
  fallback = "No se pudo completar la operación. Inténtalo de nuevo.",
): string {
  return getApiErrorMessage(error, fallback);
}
