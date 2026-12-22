import { Mail, Send } from "lucide-react";
import type { FormEventHandler } from "react";
import type { FieldErrors, UseFormRegister } from "react-hook-form";

import { AuthTextLink } from "@/features/auth/components/auth-text-link";
import type { ForgotPasswordFormValues } from "@/features/auth/types/password-reset-forms";
import { Card, CardContent, CardFooter } from "@/shared/ui/atoms/card";
import { Input } from "@/shared/ui/atoms/input";
import { FormField } from "@/shared/ui/molecules/form-field";
import { SubmitButton } from "@/shared/ui/molecules/submit-button";
import { FormErrorAlert } from "@/shared/ui/organisms/form-error-alert";

type ForgotPasswordFormProps = {
  register: UseFormRegister<ForgotPasswordFormValues>;
  errors: FieldErrors<ForgotPasswordFormValues>;
  isPending: boolean;
  errorMessage: string | null;
  onFormSubmit: FormEventHandler<HTMLFormElement>;
};

function ForgotPasswordForm({
  register,
  errors,
  isPending,
  errorMessage,
  onFormSubmit,
}: ForgotPasswordFormProps) {
  return (
    <Card>
      <form id="forgot-password-form" onSubmit={onFormSubmit} noValidate>
        <CardContent className="space-y-5">
          <FormField
            id="forgot-password-email"
            label="Correo electrónico"
            icon={Mail}
            error={errors.email?.message}
          >
            {(field) => (
              <Input
                {...field}
                type="email"
                autoComplete="email"
                placeholder="tu@fitium.app"
                readOnly={isPending}
                autoFocus
                {...register("email")}
              />
            )}
          </FormField>

          <FormErrorAlert
            title="No pudimos enviar el enlace"
            message={errorMessage ?? undefined}
          />
        </CardContent>
      </form>

      <CardFooter className="flex-col items-stretch gap-3">
        <SubmitButton
          form="forgot-password-form"
          size="lg"
          pending={isPending}
          label="Enviar enlace"
          pendingLabel="Enviando…"
          icon={Send}
        />
        <AuthTextLink to="/login">Volver a iniciar sesión</AuthTextLink>
      </CardFooter>
    </Card>
  );
}

export { ForgotPasswordForm };
