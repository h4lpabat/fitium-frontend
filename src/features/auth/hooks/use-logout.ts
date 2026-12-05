import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

// TODO(migration): import from "@/features/auth/api/auth.api" once the
// main-nav, account and change-user-password tests stop mocking "@/api/auth.api".
import { logout as logoutRequest } from "@/api/auth.api";
import { isSessionExpiredError } from "@/shared/api/http";

type UseLogoutOptions = {
  /** `false` para no mostrar toasts (p. ej. la pantalla ya muestra su propio mensaje). */
  notify?: boolean;
  /** Se ejecuta justo antes de navegar a /login (p. ej. cerrar un menú). */
  onBeforeNavigate?: () => void;
};

/**
 * Cierre de sesión único de la app. `logout()` de la API ya limpia la sesión
 * local aunque falle la petición; aquí además se vacía la caché de React Query
 * y se navega a /login. Si el servidor no confirma la revocación se avisa sin
 * mensajes técnicos. Los clics repetidos mientras está en curso se ignoran.
 */
function useLogout({ notify = true, onBeforeNavigate }: UseLogoutOptions = {}) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const inFlightRef = useRef(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const onBeforeNavigateRef = useRef(onBeforeNavigate);

  useEffect(() => {
    onBeforeNavigateRef.current = onBeforeNavigate;
  }, [onBeforeNavigate]);

  const logout = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setIsLoggingOut(true);

    let confirmed = true;

    try {
      await logoutRequest();
    } catch (error) {
      // Con la sesión ya expirada no hay nada que revocar: no es un fallo.
      confirmed = isSessionExpiredError(error);
    }

    if (notify) {
      if (confirmed) {
        toast.success("Sesión cerrada", {
          description: "Has cerrado sesión correctamente.",
        });
      } else {
        toast.warning("Sesión cerrada en este equipo", {
          description:
            "No pudimos confirmarlo con el servidor, pero tu sesión ya no está abierta aquí.",
        });
      }
    }

    queryClient.clear();
    onBeforeNavigateRef.current?.();
    navigate("/login", { replace: true });

    inFlightRef.current = false;
    setIsLoggingOut(false);
  }, [navigate, notify, queryClient]);

  return { logout, isLoggingOut };
}

export { useLogout, type UseLogoutOptions };
