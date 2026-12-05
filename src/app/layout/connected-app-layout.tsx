import { useCallback, useRef } from "react";

import { useLogout } from "@/features/auth/hooks/use-logout";
import { useAuthStore } from "@/features/auth/store/auth.store";
import { AppLayout } from "@/shared/ui/templates/app-layout";

/**
 * App-level composition: feeds the presentational `AppLayout` with the current
 * session and the app's single logout flow.
 */
function ConnectedAppLayout() {
  const userName = useAuthStore((state) => state.user?.name ?? null);
  const closeMenuRef = useRef<(() => void) | null>(null);
  const { logout, isLoggingOut } = useLogout({
    onBeforeNavigate: () => closeMenuRef.current?.(),
  });

  const handleLogout = useCallback(
    (closeMenu: () => void) => {
      closeMenuRef.current = closeMenu;
      void logout();
    },
    [logout],
  );

  return (
    <AppLayout
      accountSession={{ userName, isLoggingOut, onLogout: handleLogout }}
    />
  );
}

export { ConnectedAppLayout };
