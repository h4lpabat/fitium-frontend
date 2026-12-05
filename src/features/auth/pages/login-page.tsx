import { LoginForm } from "@/features/auth/components/login-form";
import { useLoginForm } from "@/features/auth/hooks/use-login-form";
import { PageHeader } from "@/shared/ui/atoms/page-header";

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
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 py-10">
        <div className="space-y-8">
          <PageHeader
            title="Iniciar sesión"
            description="Accede con tu cuenta para gestionar la caja y las ventas del gimnasio."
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
