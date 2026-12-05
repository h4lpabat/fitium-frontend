import { ArrowLeft, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { ChangePasswordForm } from "@/features/account/components/change-password-form";
import { PasswordChangedNotice } from "@/features/account/components/password-changed-notice";
// TODO(migration): import from features/auth when the auth slice is merged
import { useLogout } from "@/hooks/use-logout";
import { Button } from "@/shared/ui/atoms/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/atoms/card";
import { PageHeader } from "@/shared/ui/atoms/page-header";
import { EmptyState } from "@/shared/ui/molecules/state-view";
// TODO(migration): import from features/auth when the auth slice is merged
import { useAuthStore } from "@/store/auth.store";

function ChangeUserPassword() {
  const user = useAuthStore((state) => state.user);
  const [hasPasswordChanged, setHasPasswordChanged] = useState(false);
  const { logout, isLoggingOut } = useLogout({ notify: false });

  const pageHeader = (
    <PageHeader
      title="Contraseña"
      description="Actualiza la contraseña de tu cuenta para mantener el acceso seguro al sistema."
      action={
        <Button asChild variant="outline">
          <Link to="/mi-cuenta">
            <ArrowLeft />
            Mi cuenta
          </Link>
        </Button>
      }
    />
  );

  if (!user && !hasPasswordChanged) {
    return (
      <div className="space-y-8">
        {pageHeader}
        <EmptyState
          icon={ShieldCheck}
          title="Inicia sesión para continuar"
          description="Necesitas una sesión activa para cambiar la contraseña de tu cuenta."
          actions={
            <Button
              asChild
            >
              <Link to="/login">Iniciar sesión</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {pageHeader}

      <Card className="mx-auto w-full max-w-md">
        <CardHeader>
          <div className="mb-1 flex items-center gap-2 text-muted-foreground">
            <ShieldCheck className="size-4" aria-hidden="true" />
            <span className="text-xs font-medium">Seguridad de la cuenta</span>
          </div>
          <CardTitle as="h2" className="text-xl">
            Cambiar contraseña
          </CardTitle>
          <CardDescription>
            Ingresa tu contraseña actual y define una nueva de al menos 8
            caracteres.
          </CardDescription>
        </CardHeader>

        {hasPasswordChanged ? (
          <PasswordChangedNotice
            isLoggingOut={isLoggingOut}
            onGoToLoginClick={() => void logout()}
          />
        ) : (
          <ChangePasswordForm
            onPasswordChanged={() => setHasPasswordChanged(true)}
          />
        )}
      </Card>
    </div>
  );
}

export { ChangeUserPassword };
