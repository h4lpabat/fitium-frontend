import { useQueryClient } from "@tanstack/react-query";
import { KeyRound, LogOut, ShieldCheck, UserRound } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/state-view";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui";
import { useAuthStore } from "@/store/auth.store";
import { logout } from "@/api/auth.api";

function Account() {
  const user = useAuthStore((state) => state.user);
  const clearSession = useAuthStore((state) => state.clearSession);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  async function handleLogout() {
    let revoked = false;

    try {
      await logout();
      revoked = true;
    } catch {
    } finally {
      if (revoked) {
        toast.success("Sesión cerrada", {
          description: "Has cerrado sesión correctamente.",
        });
      } else {
        toast.error("No se pudo revocar la sesión en el servidor", {
          description: "La sesión local se cerró de todos modos.",
        });
      }

      clearSession();
      queryClient.clear();
      navigate("/login", { replace: true });
    }
  }

  if (!user) {
    return (
      <div className="space-y-8">
        <PageHeader
          title="Mi cuenta"
          description="Consulta tu sesión y gestiona la seguridad de tu acceso."
        />

        <EmptyState
          icon={ShieldCheck}
          title="Inicia sesión para continuar"
          description="Necesitas una sesión activa para consultar tu cuenta y cambiar tu contraseña."
          actions={
            <Button
              asChild
              className="bg-ember text-primary-foreground shadow-sm hover:brightness-[1.03]"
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
      <PageHeader
        title="Mi cuenta"
        description="Consulta tu sesión y gestiona la seguridad de tu acceso."
      />

      <Card className="mx-auto w-full max-w-xl">
        <CardHeader>
          <div className="mb-1 flex items-center gap-2 text-muted-foreground">
            <UserRound className="size-4" aria-hidden="true" />
            <span className="text-xs font-medium">Cuenta</span>
          </div>
          <CardTitle className="text-xl">{user.name}</CardTitle>
          <CardDescription>Sesión activa en este dispositivo.</CardDescription>
        </CardHeader>

        <CardContent>
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-muted/30 p-4">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-2xl bg-accent text-accent-foreground shadow-xs ring-1 ring-black/[0.03] dark:ring-white/[0.05]">
                <ShieldCheck className="size-5" aria-hidden="true" />
              </span>
              <div className="space-y-0.5">
                <p className="text-sm font-medium">Contraseña y acceso</p>
                <p className="text-xs text-muted-foreground">
                  Actualiza tu contraseña cuando lo necesites.
                </p>
              </div>
            </div>

            <Button asChild variant="outline">
              <Link to="/mi-cuenta/contrasena">
                <KeyRound />
                Cambiar contraseña
              </Link>
            </Button>
          </div>
        </CardContent>

        <CardFooter className="justify-end">
          <Button
            variant="ghost"
            className="text-muted-foreground"
            onClick={handleLogout}
          >
            <LogOut />
            Cerrar sesión
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

export { Account };
