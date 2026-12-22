import { useSearchParams } from "react-router-dom";

import { AuthPageShell } from "@/features/auth/components/auth-page-shell";
import { InvalidResetLinkNotice } from "@/features/auth/components/invalid-reset-link-notice";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";
import { useResetPasswordForm } from "@/features/auth/hooks/use-reset-password-form";
import { isWellFormedResetToken } from "@/features/auth/types/password-reset-forms";
import { PageHeader } from "@/shared/ui/atoms/page-header";

function ResetPasswordContent({ token }: { token: string }) {
  const {
    register,
    errors,
    isPending,
    isLinkRejected,
    errorMessage,
    handleFormSubmit,
  } = useResetPasswordForm(token);

  if (isLinkRejected) {
    return <InvalidResetLinkNotice shouldTakeFocus />;
  }

  return (
    <ResetPasswordForm
      register={register}
      errors={errors}
      isPending={isPending}
      errorMessage={errorMessage}
      onFormSubmit={handleFormSubmit}
    />
  );
}

function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  return (
    <AuthPageShell>
      <PageHeader title="Nueva contraseña" />

      {isWellFormedResetToken(token) ? (
        // Keyed: opening another link starts from a clean form.
        <ResetPasswordContent key={token} token={token} />
      ) : (
        <InvalidResetLinkNotice />
      )}
    </AuthPageShell>
  );
}

export { ResetPasswordPage };
