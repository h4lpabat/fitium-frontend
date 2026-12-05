import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";

import { useAuthStore } from "@/features/auth/store/auth.store";

function AuthGuard({ children }: { children: ReactNode }) {
  const isAuthenticated = useAuthStore((state) =>
    Boolean(state.accessToken && state.refreshToken),
  );
  const location = useLocation();

  if (!isAuthenticated) {
    const nextPath = `${location.pathname}${location.search}${location.hash}`;

    return (
      <Navigate
        to={`/login?next=${encodeURIComponent(nextPath)}`}
        replace
      />
    );
  }

  return <>{children}</>;
}

export { AuthGuard };
