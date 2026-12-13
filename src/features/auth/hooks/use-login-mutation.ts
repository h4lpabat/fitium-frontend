import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";

import { getLoginErrorMessage, login } from "@/features/auth/api/auth.api";
import type { LoginFormValues } from "@/features/auth/types/login-form";
import { getSafeRedirectPath } from "@/features/auth/utils/get-safe-redirect-path";
import { formatPersonName } from "@/shared/utils/display-text";

type UseLoginMutationOptions = {
  onLoginError: (message: string) => void;
};

/**
 * Starts a session. On success it greets the user, drops any cached data from
 * a previous session and goes to the safe `?next=` path. Errors are reported
 * through `onLoginError` so the form shows them inline (no error toast).
 */
export function useLoginMutation({ onLoginError }: UseLoginMutationOptions) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ email, password }: LoginFormValues) =>
      login(email.trim(), password),
    onSuccess: (session) => {
      toast.success("Bienvenido de nuevo", {
        description: `Hola, ${formatPersonName(session.user.name)}.`,
      });
      queryClient.clear();

      navigate(getSafeRedirectPath(searchParams.get("next")), {
        replace: true,
      });
    },
    onError: (error) => {
      onLoginError(
        getLoginErrorMessage(
          error,
          "No se pudo completar la operación. Inténtalo de nuevo.",
        ),
      );
    },
  });
}
