import { CheckCircle2, Info, LockKeyhole, LogIn, Mail } from "lucide-react";
import type { FormEventHandler } from "react";
import type { FieldErrors, UseFormRegister } from "react-hook-form";

import { AuthTextLink } from "@/features/auth/components/auth-text-link";
import type { LoginFormValues } from "@/features/auth/types/login-form";
import { SESSION_EXPIRED_MESSAGE } from "@/shared/api/http";
import { Card, CardContent, CardFooter } from "@/shared/ui/atoms/card";
import { Input } from "@/shared/ui/atoms/input";
import { FormField } from "@/shared/ui/molecules/form-field";
import { SubmitButton } from "@/shared/ui/molecules/submit-button";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/shared/ui/organisms/alert";
import { FormErrorAlert } from "@/shared/ui/organisms/form-error-alert";
import { PasswordField } from "@/shared/ui/organisms/password-field";

type LoginFormProps = {
  register: UseFormRegister<LoginFormValues>;
  errors: FieldErrors<LoginFormValues>;
  isPending: boolean;
  isSubmitting: boolean;
  shouldShowSessionExpiredNotice: boolean;
  shouldShowPasswordResetNotice: boolean;
  onFormSubmit: FormEventHandler<HTMLFormElement>;
};

function LoginForm({
  register,
  errors,
  isPending,
  isSubmitting,
  shouldShowSessionExpiredNotice,
  shouldShowPasswordResetNotice,
  onFormSubmit,
}: LoginFormProps) {
  return (
    <Card>
      <form id="login-form" onSubmit={onFormSubmit} noValidate>
        <CardContent className="space-y-5">
          {shouldShowSessionExpiredNotice ? (
            <Alert variant="info" role="alert">
              <Info />
              <AlertTitle>Sesión expirada</AlertTitle>
              <AlertDescription>{SESSION_EXPIRED_MESSAGE}</AlertDescription>
            </Alert>
          ) : null}

          {shouldShowPasswordResetNotice ? (
            <Alert variant="success" role="alert">
              <CheckCircle2 aria-hidden="true" />
              <AlertDescription>
                Contraseña actualizada. Ya puedes iniciar sesión con la nueva.
              </AlertDescription>
            </Alert>
          ) : null}

          <FormField
            id="login-email"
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

          <div className="space-y-1">
            <PasswordField
              id="login-password"
              label="Contraseña"
              icon={LockKeyhole}
              error={errors.password?.message}
              autoComplete="current-password"
              placeholder="Tu contraseña"
              readOnly={isPending}
              toggleDisabled={isPending}
              {...register("password")}
            />
            <div className="flex justify-end">
              <AuthTextLink to="/olvide-contrasena">
                ¿Olvidaste tu contraseña?
              </AuthTextLink>
            </div>
          </div>

          <FormErrorAlert
            title="No pudimos iniciar sesión"
            message={errors.root?.server?.message}
          />
        </CardContent>
      </form>

      <CardFooter className="flex-col items-stretch gap-3">
        <SubmitButton
          form="login-form"
          size="lg"
          pending={isPending || isSubmitting}
          label="Entrar"
          pendingLabel="Iniciando sesión…"
          icon={LogIn}
        />
        <p className="text-center text-xs text-muted-foreground">
          Tu sesión se mantiene de forma segura en este dispositivo.
        </p>
      </CardFooter>
    </Card>
  );
}

export { LoginForm, type LoginFormProps };
