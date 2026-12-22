import { AuthPageShell } from "@/features/auth/components/auth-page-shell";
import { LoginForm } from "@/features/auth/components/login-form";
import { LoginWelcomePanel } from "@/features/auth/components/login-welcome-panel";
import { useLoginForm } from "@/features/auth/hooks/use-login-form";
import { PageHeader } from "@/shared/ui/atoms/page-header";

function Login() {
  const {
    register,
    errors,
    isPending,
    isSubmitting,
    shouldShowSessionExpiredNotice,
    shouldShowPasswordResetNotice,
    handleFormSubmit,
  } = useLoginForm();

  return (
    <AuthPageShell aside={<LoginWelcomePanel />}>
      <PageHeader
        title="Iniciar sesión"
        description="Ingresa tu correo y contraseña para empezar a trabajar."
      />

      <LoginForm
        register={register}
        errors={errors}
        isPending={isPending}
        isSubmitting={isSubmitting}
        shouldShowSessionExpiredNotice={shouldShowSessionExpiredNotice}
        shouldShowPasswordResetNotice={shouldShowPasswordResetNotice}
        onFormSubmit={handleFormSubmit}
      />
    </AuthPageShell>
  );
}

export { Login };
