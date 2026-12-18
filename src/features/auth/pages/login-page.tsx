import { LoginForm } from "@/features/auth/components/login-form";
import { useLoginForm } from "@/features/auth/hooks/use-login-form";
import { BrandLogo } from "@/shared/ui/atoms/brand-logo";
import { PageHeader } from "@/shared/ui/atoms/page-header";
import { ThemeToggle } from "@/shared/ui/molecules/theme-toggle";

function Login() {
  const {
    register,
    errors,
    isPending,
    isSubmitting,
    shouldShowSessionExpiredNotice,
    handleFormSubmit,
  } = useLoginForm();

  return (
    <div className="flex min-h-svh flex-col bg-background font-sans text-foreground">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 pt-6">
        <BrandLogo />
        <ThemeToggle />
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 py-10">
        <div className="mx-auto w-full max-w-md space-y-6">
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
            onFormSubmit={handleFormSubmit}
          />
        </div>
      </main>
    </div>
  );
}

export { Login };
