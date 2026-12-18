import { LoginForm } from "@/features/auth/components/login-form";
import { LoginWelcomePanel } from "@/features/auth/components/login-welcome-panel";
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
      {/* Pressing the header with a pointer keeps the focus in the form, so switching the theme
          does not trigger the blur validation of a field still being filled. */}
      <header
        className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 pt-6"
        onMouseDown={(event) => event.preventDefault()}
      >
        <BrandLogo />
        <ThemeToggle />
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 content-center gap-10 px-6 py-10 lg:grid-cols-2 lg:gap-16">
        <div className="mx-auto w-full max-w-md space-y-6 lg:mx-0 lg:py-10">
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

        <LoginWelcomePanel />
      </main>
    </div>
  );
}

export { Login };
