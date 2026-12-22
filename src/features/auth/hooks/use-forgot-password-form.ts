import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";

import { requestPasswordReset } from "@/features/auth/api/auth.api";
import {
  forgotPasswordFormSchema,
  type ForgotPasswordFormValues,
} from "@/features/auth/types/password-reset-forms";
import { getApiErrorMessage } from "@/shared/api/http";

/** State of the "forgot password" form: one request at a time, inline errors. */
export function useForgotPasswordForm() {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordFormSchema),
    defaultValues: { email: "" },
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  const mutation = useMutation({
    mutationFn: ({ email }: ForgotPasswordFormValues) =>
      requestPasswordReset(email),
  });

  function submitForgotPasswordValues(values: ForgotPasswordFormValues) {
    if (!mutation.isPending) {
      mutation.mutate(values);
    }
  }

  return {
    register,
    errors,
    isPending: mutation.isPending || isSubmitting,
    isRequestSent: mutation.isSuccess,
    errorMessage: mutation.error ? getApiErrorMessage(mutation.error) : null,
    handleFormSubmit: handleSubmit(submitForgotPasswordValues),
  };
}
