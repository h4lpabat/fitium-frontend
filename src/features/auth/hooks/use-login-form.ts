import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useLocation, useNavigate } from "react-router-dom";

import { useLoginMutation } from "@/features/auth/hooks/use-login-mutation";
import { useAuthStore } from "@/features/auth/store/auth.store";
import {
  loginSchema,
  type LoginFormValues,
} from "@/features/auth/types/login-form";

/**
 * Login form state: validation on blur, one request at a time, server errors
 * shown inline (focus back to the password) and the "session expired" or
 * "password updated" notice while no login attempt has failed.
 */
export function useLoginForm() {
  const isSessionExpired = useAuthStore(
    (state) => state.endReason === "expired",
  );

  const location = useLocation();
  const navigate = useNavigate();
  const isArrivingFromPasswordReset =
    (location.state as { passwordReset?: boolean } | null)?.passwordReset ===
    true;
  const [hasResetPassword] = useState(isArrivingFromPasswordReset);

  // Kept for this visit only: history state would repeat the notice on reload.
  useEffect(() => {
    if (isArrivingFromPasswordReset) {
      navigate(
        { pathname: location.pathname, search: location.search },
        { replace: true, state: null },
      );
    }
  }, [isArrivingFromPasswordReset, location.pathname, location.search, navigate]);

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  const loginMutation = useLoginMutation({
    onLoginError: (message) => {
      setError("root.server", {
        type: "server",
        message,
      });
      setFocus("password");
    },
  });

  function submitLoginValues(values: LoginFormValues) {
    if (loginMutation.isPending) {
      return;
    }

    clearErrors("root.server");
    loginMutation.mutate(values);
  }

  return {
    register,
    errors,
    isSubmitting,
    isPending: loginMutation.isPending,
    shouldShowSessionExpiredNotice:
      isSessionExpired && !hasResetPassword && !loginMutation.isError,
    shouldShowPasswordResetNotice: hasResetPassword && !loginMutation.isError,
    handleFormSubmit: handleSubmit(submitLoginValues),
  };
}
