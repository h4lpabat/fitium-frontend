import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";

import {
  isInvalidResetTokenError,
  resetPassword,
} from "@/features/auth/api/auth.api";
import { useAuthStore } from "@/features/auth/store/auth.store";
import {
  resetPasswordFormSchema,
  type ResetPasswordFormValues,
} from "@/features/auth/types/password-reset-forms";
import { getApiErrorMessage } from "@/shared/api/http";

/**
 * State of the "new password" form. On success it goes to the login screen; a
 * rejected token is reported apart because retrying with it is pointless.
 */
export function useResetPasswordForm(token: string) {
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordFormSchema),
    defaultValues: { newPassword: "", confirmPassword: "" },
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  const mutation = useMutation({
    mutationFn: ({ newPassword }: ResetPasswordFormValues) =>
      resetPassword(token, newPassword),
    onSuccess: () => {
      // The server revokes every session with the new password.
      useAuthStore.getState().clearSession(null);
      navigate("/login", { replace: true, state: { passwordReset: true } });
    },
  });

  function submitResetPasswordValues(values: ResetPasswordFormValues) {
    if (!mutation.isPending) {
      mutation.mutate(values);
    }
  }

  return {
    register,
    errors,
    isPending: mutation.isPending || isSubmitting,
    isLinkRejected: isInvalidResetTokenError(mutation.error),
    errorMessage: mutation.error ? getApiErrorMessage(mutation.error) : null,
    handleFormSubmit: handleSubmit(submitResetPasswordValues),
  };
}
