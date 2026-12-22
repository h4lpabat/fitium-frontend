import { KeyRound, LockKeyhole } from "lucide-react";
import { useState, type FormEventHandler } from "react";
import type { FieldErrors, UseFormRegister } from "react-hook-form";

import { AuthTextLink } from "@/features/auth/components/auth-text-link";
import type { ResetPasswordFormValues } from "@/features/auth/types/password-reset-forms";
import { Card, CardContent, CardFooter } from "@/shared/ui/atoms/card";
import { SubmitButton } from "@/shared/ui/molecules/submit-button";
import { FormErrorAlert } from "@/shared/ui/organisms/form-error-alert";
import { PasswordField } from "@/shared/ui/organisms/password-field";

type ResetPasswordFormProps = {
  register: UseFormRegister<ResetPasswordFormValues>;
  errors: FieldErrors<ResetPasswordFormValues>;
  isPending: boolean;
  errorMessage: string | null;
  onFormSubmit: FormEventHandler<HTMLFormElement>;
};

function ResetPasswordForm({
  register,
  errors,
  isPending,
  errorMessage,
  onFormSubmit,
}: ResetPasswordFormProps) {
  const [arePasswordsVisible, setArePasswordsVisible] = useState(false);

  // One visibility toggle state shared by both fields.
  const sharedPasswordProps = {
    visible: arePasswordsVisible,
    onVisibleChange: setArePasswordsVisible,
    icon: LockKeyhole,
    autoComplete: "new-password",
    readOnly: isPending,
    toggleDisabled: isPending,
  };

  return (
    <Card>
      <form id="reset-password-form" onSubmit={onFormSubmit} noValidate>
        <CardContent className="space-y-4">
          <PasswordField
            id="reset-new-password"
            label="Nueva contraseña"
            error={errors.newPassword?.message}
            help="Mínimo 8 caracteres, con mayúscula, minúscula, número y símbolo."
            autoFocus
            {...sharedPasswordProps}
            {...register("newPassword")}
          />
          <PasswordField
            id="reset-confirm-password"
            label="Confirmar contraseña"
            error={errors.confirmPassword?.message}
            {...sharedPasswordProps}
            {...register("confirmPassword")}
          />

          <FormErrorAlert
            title="No pudimos guardar la contraseña"
            message={errorMessage ?? undefined}
          />
        </CardContent>
      </form>

      <CardFooter className="flex-col items-stretch gap-3">
        <SubmitButton
          form="reset-password-form"
          size="lg"
          pending={isPending}
          label="Guardar contraseña"
          pendingLabel="Guardando…"
          icon={KeyRound}
        />
        <AuthTextLink to="/login">Volver a iniciar sesión</AuthTextLink>
      </CardFooter>
    </Card>
  );
}

export { ResetPasswordForm };
