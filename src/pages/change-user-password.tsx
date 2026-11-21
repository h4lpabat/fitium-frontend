import { changePassword, logout } from "@/api/auth.api";
import { getApiErrorMessage } from "@/api/http";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/state-view";
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Spinner,
} from "@/components/ui";
import { useAuthStore } from "@/store/auth.store";
import { cn } from "@/lib/utils";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import z from "zod";

const passwordSchema = z
  .object({
    currentPassword: z
      .string("La contraseña actual es obligatoria.")
      .min(8, "La contraseña actual debe tener al menos 8 caracteres."),
    newPassword: z
      .string("La nueva contraseña es obligatoria.")
      .min(8, "La nueva contraseña debe tener al menos 8 caracteres."),
    confirmPassword: z
      .string("Confirma la nueva contraseña.")
      .min(8, "La confirmación debe tener al menos 8 caracteres."),
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "La nueva contraseña no puede ser igual a la actual",
    path: ["newPassword"],
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Las contraseñas nuevas no coinciden",
    path: ["confirmPassword"],
  });

type PasswordFormValues = z.infer<typeof passwordSchema>;

function ChangeUserPassword() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const clearSession = useAuthStore((state) => state.clearSession);
  const [showPasswords, setShowPasswords] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      confirmPassword: "",
      currentPassword: "",
      newPassword: "",
    },
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  const mutation = useMutation({
    mutationFn: ({ currentPassword, newPassword }: PasswordFormValues) => {
      if (!user) {
        throw new Error(
          "No se identificó el usuario que intenta cambiar la contraseña.",
        );
      }

      return changePassword(user.id, currentPassword, newPassword);
    },
    onSuccess: async () => {
      toast.success("Contraseña actualizada", {
        description:
          "Vuelve a iniciar sesión con tu nueva contraseña para continuar.",
      });

      try {
        await logout();
      } catch {
      } finally {
        setSuccessMessage("Tu contraseña se actualizó correctamente.");
        reset();
        clearSession();
        queryClient.clear();
        navigate("/login", { replace: true });
      }
    },
    onError: (error) => {
      toast.error("No se pudo actualizar la contraseña", {
        description: getApiErrorMessage(
          error,
          "Verifica tu contraseña actual e inténtalo de nuevo.",
        ),
      });
      setFocus("currentPassword");
    },
  });

  function onSubmit(values: PasswordFormValues) {
    if (mutation.isPending) {
      return;
    }

    setSuccessMessage(null);
    mutation.mutate(values);
  }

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

  if (!user) {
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
      {pageHeader}

      <Card className="mx-auto w-full max-w-md">
        <CardHeader>
          <div className="mb-1 flex items-center gap-2 text-muted-foreground">
            <ShieldCheck className="size-4" aria-hidden="true" />
            <span className="text-xs font-medium">Seguridad de la cuenta</span>
          </div>
          <CardTitle className="text-xl">Cambiar contraseña</CardTitle>
          <CardDescription>
            Ingresa tu contraseña actual y define una nueva de al menos 8
            caracteres.
          </CardDescription>
          <CardAction>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="rounded-full text-muted-foreground"
              onClick={() => setShowPasswords((current) => !current)}
              aria-label={
                showPasswords ? "Ocultar contraseñas" : "Mostrar contraseñas"
              }
              aria-pressed={showPasswords}
              disabled={mutation.isPending}
            >
              {showPasswords ? <EyeOff /> : <Eye />}
            </Button>
          </CardAction>
        </CardHeader>

        <form
          id="change-password-form"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          <CardContent className="space-y-4">
            {successMessage ? (
              <Alert variant="success" role="alert">
                <CheckCircle2 />
                <AlertTitle>Contraseña actualizada</AlertTitle>
                <AlertDescription>{successMessage}</AlertDescription>
              </Alert>
            ) : null}

            <div className="space-y-2">
              <Label htmlFor="current-password">Contraseña actual</Label>
              <div className="relative">
                <LockKeyhole
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="current-password"
                  type={showPasswords ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Tu contraseña actual"
                  className="pl-9"
                  aria-invalid={errors.currentPassword ? true : undefined}
                  aria-describedby={
                    errors.currentPassword
                      ? "current-password-error"
                      : undefined
                  }
                  readOnly={mutation.isPending}
                  autoFocus
                  {...register("currentPassword")}
                />
              </div>
              {errors.currentPassword ? (
                <p
                  id="current-password-error"
                  role="alert"
                  className="text-xs font-medium text-destructive"
                >
                  {errors.currentPassword.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="new-password">Contraseña nueva</Label>
              <div className="relative">
                <LockKeyhole
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="new-password"
                  type={showPasswords ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Una contraseña segura"
                  className="pl-9"
                  aria-invalid={errors.newPassword ? true : undefined}
                  aria-describedby={
                    errors.newPassword ? "new-password-error" : undefined
                  }
                  readOnly={mutation.isPending}
                  {...register("newPassword")}
                />
              </div>
              {errors.newPassword ? (
                <p
                  id="new-password-error"
                  role="alert"
                  className="text-xs font-medium text-destructive"
                >
                  {errors.newPassword.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirm-password">
                Confirmar contraseña nueva
              </Label>
              <div className="relative">
                <LockKeyhole
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="confirm-password"
                  type={showPasswords ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Repite la nueva contraseña"
                  className="pl-9"
                  aria-invalid={errors.confirmPassword ? true : undefined}
                  aria-describedby={
                    errors.confirmPassword
                      ? "confirm-password-error"
                      : undefined
                  }
                  readOnly={mutation.isPending}
                  {...register("confirmPassword")}
                />
              </div>
              {errors.confirmPassword ? (
                <p
                  id="confirm-password-error"
                  role="alert"
                  className="text-xs font-medium text-destructive"
                >
                  {errors.confirmPassword.message}
                </p>
              ) : null}
            </div>

            {mutation.isError ? (
              <Alert variant="destructive">
                <TriangleAlert />
                <AlertTitle>No pudimos cambiar la contraseña</AlertTitle>
                <AlertDescription>
                  {getApiErrorMessage(
                    mutation.error,
                    "Verifica tu contraseña actual e inténtalo de nuevo.",
                  )}
                </AlertDescription>
              </Alert>
            ) : null}
          </CardContent>
        </form>

        <CardFooter className="flex-col items-stretch gap-3">
          <Button
            form="change-password-form"
            type="submit"
            size="lg"
            className={cn(
              "bg-ember text-primary-foreground shadow-sm hover:brightness-[1.03]",
              (mutation.isPending || isSubmitting) &&
                "pointer-events-none opacity-50",
            )}
            aria-disabled={mutation.isPending || isSubmitting}
          >
            {mutation.isPending ? (
              <Spinner className="text-current" />
            ) : (
              <KeyRound />
            )}
            {mutation.isPending ? "Cambiando…" : "Cambiar contraseña"}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            Usa al menos 8 caracteres y evita reutilizar tu contraseña actual.
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}

export { ChangeUserPassword };
