import { MailCheck } from "lucide-react";

import { AuthPageShell } from "@/features/auth/components/auth-page-shell";
import { AuthTextLink } from "@/features/auth/components/auth-text-link";
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";
import { useForgotPasswordForm } from "@/features/auth/hooks/use-forgot-password-form";
import {
  FOCUS_TARGET_CLASS_NAME,
  focusOnAttach,
} from "@/features/auth/utils/focus-on-attach";
import { PageHeader } from "@/shared/ui/atoms/page-header";
import { Alert, AlertDescription } from "@/shared/ui/organisms/alert";

function ForgotPasswordPage() {
  const {
    register,
    errors,
    isPending,
    isRequestSent,
    errorMessage,
    handleFormSubmit,
  } = useForgotPasswordForm();

  return (
    <AuthPageShell>
      <PageHeader
        title="Recuperar contraseña"
        description={
          isRequestSent
            ? undefined
            : "Escribe el correo con el que entras a Fitium y te enviaremos un enlace."
        }
      />

      {isRequestSent ? (
        <div className="space-y-4">
          <Alert
            variant="success"
            role="alert"
            ref={focusOnAttach}
            tabIndex={-1}
            className={FOCUS_TARGET_CLASS_NAME}
          >
            <MailCheck aria-hidden="true" />
            <AlertDescription>
              Si el correo está registrado, te enviamos un enlace para
              restablecer la contraseña. Revisa también la carpeta de spam. El
              enlace vence en 30 minutos.
            </AlertDescription>
          </Alert>
          <AuthTextLink to="/login">Volver a iniciar sesión</AuthTextLink>
        </div>
      ) : (
        <ForgotPasswordForm
          register={register}
          errors={errors}
          isPending={isPending}
          errorMessage={errorMessage}
          onFormSubmit={handleFormSubmit}
        />
      )}
    </AuthPageShell>
  );
}

export { ForgotPasswordPage };
