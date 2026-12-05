import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound, LockKeyhole } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { useChangeUserPasswordMutation } from "@/features/account/hooks/use-change-user-password-mutation";
import {
  changePasswordFormSchema,
  type ChangePasswordFormValues,
} from "@/features/account/types/change-password-form";
import { CardContent, CardFooter } from "@/shared/ui/atoms/card";
import { SubmitButton } from "@/shared/ui/molecules/submit-button";
import { FormErrorAlert } from "@/shared/ui/organisms/form-error-alert";
import { PasswordField } from "@/shared/ui/organisms/password-field";

type ChangePasswordFormProps = {
  onPasswordChanged: () => void;
};

/** Current/new/confirm password form with its footer, rendered inside a Card. */
function ChangePasswordForm({ onPasswordChanged }: ChangePasswordFormProps) {
  const [arePasswordsVisible, setArePasswordsVisible] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordFormSchema),
    defaultValues: {
      confirmPassword: "",
      currentPassword: "",
      newPassword: "",
    },
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  const mutation = useChangeUserPasswordMutation({
    onChanged: () => {
      reset();
      onPasswordChanged();
    },
    onFailed: () => setFocus("currentPassword"),
  });

  function handleFormSubmit(values: ChangePasswordFormValues) {
    if (mutation.isPending) {
      return;
    }

    mutation.mutate(values);
  }

  // One visibility toggle shared by the three fields.
  const sharedPasswordProps = {
    visible: arePasswordsVisible,
    onVisibleChange: setArePasswordsVisible,
    icon: LockKeyhole,
    readOnly: mutation.isPending,
    toggleDisabled: mutation.isPending,
  };

  return (
    <>
      <form
        id="change-password-form"
        onSubmit={handleSubmit(handleFormSubmit)}
        noValidate
      >
        <CardContent className="space-y-4">
          <PasswordField
            id="current-password"
            label="Contraseña actual"
            error={errors.currentPassword?.message}
            autoComplete="current-password"
            placeholder="Tu contraseña actual"
            autoFocus
            {...sharedPasswordProps}
            {...register("currentPassword")}
          />
          <PasswordField
            id="new-password"
            label="Contraseña nueva"
            error={errors.newPassword?.message}
            autoComplete="new-password"
            placeholder="Una contraseña segura"
            {...sharedPasswordProps}
            {...register("newPassword")}
          />
          <PasswordField
            id="confirm-password"
            label="Confirmar contraseña nueva"
            error={errors.confirmPassword?.message}
            autoComplete="new-password"
            placeholder="Repite la nueva contraseña"
            {...sharedPasswordProps}
            {...register("confirmPassword")}
          />

          <FormErrorAlert
            title="No pudimos cambiar la contraseña"
            message={mutation.errorMessage ?? undefined}
          />
        </CardContent>
      </form>

      <CardFooter className="flex-col items-stretch gap-3">
        <SubmitButton
          form="change-password-form"
          size="lg"
          pending={mutation.isPending || isSubmitting}
          label="Cambiar contraseña"
          pendingLabel="Cambiando…"
          icon={KeyRound}
        />
        <p className="text-center text-xs text-muted-foreground">
          Usa al menos 8 caracteres y evita reutilizar tu contraseña actual.
        </p>
      </CardFooter>
    </>
  );
}

export { ChangePasswordForm };
