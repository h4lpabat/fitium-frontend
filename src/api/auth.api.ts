import { getApiErrorMessage, http, type ApiResponse } from "@/api/http";
import {
  useAuthStore,
  type AuthSession,
  type AuthUser,
} from "@/store/auth.store";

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

export async function logout(): Promise<void> {
  await http.post<ApiResponse<void>>("/auth/logout");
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
