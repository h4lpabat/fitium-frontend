import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

import { useAuthStore } from "@/features/auth/store/auth.store";

/**
 * Mantiene la caché de TanStack Query coherente cuando la sesión cambia en otra
 * pestaña. Un refresh normal conserva el mismo usuario y no borra la caché; un
 * login, logout o cambio de usuario sí.
 */
function SessionSync() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id ?? null);
  const hasSession = useAuthStore((state) =>
    Boolean(state.accessToken && state.refreshToken),
  );
  const previous = useRef({ userId, hasSession });

  useEffect(() => {
    const previousValue = previous.current;

    if (
      previousValue.userId !== userId ||
      previousValue.hasSession !== hasSession
    ) {
      queryClient.clear();
    }

    previous.current = { userId, hasSession };
  }, [hasSession, queryClient, userId]);

  return null;
}

export { SessionSync };
