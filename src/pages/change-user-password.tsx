import { changePassword } from "@/api/auth.api";
import { FormErrorAlert } from "@/components/form/form-error-alert";
import { PasswordField } from "@/components/form/password-field";
import { SubmitButton } from "@/components/form/submit-button";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/state-view";
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui";
import { useLogout } from "@/hooks/use-logout";
import { useToastMutation } from "@/hooks/use-toast-mutation";
import { useAuthStore } from "@/store/auth.store";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  LockKeyhole,
  LogIn,
  ShieldCheck,
} from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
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
  const user = useAuthStore((state) => state.user);
  const [showPasswords, setShowPasswords] = useState(false);
  const [changed, setChanged] = useState(false);
  const { logout, isLoggingOut } = useLogout({ notify: false });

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

  const mutation = useToastMutation({
    mutationFn: ({ currentPassword, newPassword }: PasswordFormValues) => {
      if (!user) {
        throw new Error(
          "No se identificó el usuario que intenta cambiar la contraseña.",
        );
      }

      return changePassword(user.id, currentPassword, newPassword);
    },
    errorDisplay: "inline",
    errorTitle: "No pudimos cambiar la contraseña",
    errorFallback: "Verifica tu contraseña actual e inténtalo de nuevo.",
    onSuccess: () => {
      reset();
      setChanged(true);
    },
    onError: () => setFocus("currentPassword"),
  });

  function onSubmit(values: PasswordFormValues) {
    if (mutation.isPending) {
      return;
    }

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

  if (!user && !changed) {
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

  // Una sola visibilidad compartida por los tres campos.
  const sharedPasswordProps = {
    visible: showPasswords,
    onVisibleChange: setShowPasswords,
    icon: LockKeyhole,
    readOnly: mutation.isPending,
    toggleDisabled: mutation.isPending,
  };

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

        {changed ? (
          <>
            <CardContent>
              <Alert variant="success" role="alert">
                <CheckCircle2 aria-hidden="true" />
                <AlertTitle>Contraseña actualizada</AlertTitle>
                <AlertDescription>
                  Tu contraseña se actualizó correctamente. Inicia sesión con tu
                  nueva contraseña.
                </AlertDescription>
              </Alert>
            </CardContent>
            <CardFooter className="flex-col items-stretch gap-3">
              <Button
                type="button"
                size="lg"
                variant="ember"
                aria-disabled={isLoggingOut ? true : undefined}
                onClick={() => void logout()}
              >
                <LogIn aria-hidden="true" data-icon="inline-start" />
                Ir a iniciar sesión
              </Button>
            </CardFooter>
          </>
        ) : (
          <>
            <form
              id="change-password-form"
              onSubmit={handleSubmit(onSubmit)}
              noValidate
            >
              <CardContent className="space-y-4">
                <PasswordField
                  id="current-password"
                  label="Contraseña actual"
                  error={errors.currentPassword?.message}
                  autoComplete="current-password"
                  placeholder="Tu contraseña actual"
                  autoFocus
                  {...sharedPasswordProps}
                  {...register("currentPassword")}
                />
                <PasswordField
                  id="new-password"
                  label="Contraseña nueva"
                  error={errors.newPassword?.message}
                  autoComplete="new-password"
                  placeholder="Una contraseña segura"
                  {...sharedPasswordProps}
                  {...register("newPassword")}
                />
                <PasswordField
                  id="confirm-password"
                  label="Confirmar contraseña nueva"
                  error={errors.confirmPassword?.message}
                  autoComplete="new-password"
                  placeholder="Repite la nueva contraseña"
                  {...sharedPasswordProps}
                  {...register("confirmPassword")}
                />

                <FormErrorAlert
                  title="No pudimos cambiar la contraseña"
                  message={mutation.errorMessage ?? undefined}
                />
              </CardContent>
            </form>

            <CardFooter className="flex-col items-stretch gap-3">
              <SubmitButton
                form="change-password-form"
                size="lg"
                pending={mutation.isPending || isSubmitting}
                label="Cambiar contraseña"
                pendingLabel="Cambiando…"
                icon={KeyRound}
              />
              <p className="text-center text-xs text-muted-foreground">
                Usa al menos 8 caracteres y evita reutilizar tu contraseña
                actual.
              </p>
            </CardFooter>
          </>
        )}
      </Card>
    </div>
  );
}

export { ChangeUserPassword };
