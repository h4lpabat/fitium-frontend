import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Info, LockKeyhole, LogIn, Mail, ShieldCheck } from "lucide-react";
import { useForm } from "react-hook-form";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";

import { getLoginErrorMessage, login } from "@/api/auth.api";
import { SESSION_EXPIRED_MESSAGE } from "@/api/http";
import { FormErrorAlert } from "@/components/form/form-error-alert";
import { FormField } from "@/components/form/form-field";
import { PasswordField } from "@/components/form/password-field";
import { SubmitButton } from "@/components/form/submit-button";
import { PageHeader } from "@/components/page-header";
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Input,
} from "@/components/ui";
import { useAuthStore } from "@/store/auth.store";
import z from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const loginSchema = z.object({
  email: z
    .string("Ingresa tu correo electrónico.")
    .trim()
    .max(50, "El correo electrónico no puede tener más de 50 caracteres.")
    .pipe(
      z.email({
        pattern: EMAIL_PATTERN,
        error: "Ingresa un correo electrónico válido.",
      }),
    ),
  password: z
    .string("El campo de contraseña es obligatorio.")
    .min(8, "La contraseña debe tener al menos 8 caracteres."),
});

type LoginFormValues = z.infer<typeof loginSchema>;

// Barra invertida o caracteres de control: el navegador los normaliza (p. ej.
// "/\evil.com" se lee como "//evil.com") y dejarían salir del sitio.
// eslint-disable-next-line no-control-regex
const UNSAFE_PATH_CHARS = /[\\\u0000-\u001f\u007f]/;

/**
 * Solo acepta rutas internas ("/algo"). Cualquier otra cosa (otro dominio,
 * un esquema como "javascript:", "//", "\") vuelve al inicio (M-5).
 */
function getSafeRedirectPath(next: string | null): string {
  if (
    !next ||
    !next.startsWith("/") ||
    next.startsWith("//") ||
    UNSAFE_PATH_CHARS.test(next)
  ) {
    return "/";
  }

  try {
    const origin = window.location.origin;
    return new URL(next, origin).origin === origin ? next : "/";
  } catch {
    return "/";
  }
}

function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const sessionExpired = useAuthStore(
    (state) => state.endReason === "expired",
  );

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  const mutation = useMutation({
    mutationFn: ({ email, password }: LoginFormValues) =>
      login(email.trim(), password),
    onSuccess: (session) => {
      toast.success("Bienvenido de nuevo", {
        description: `Hola, ${session.user.name}.`,
      });
      queryClient.clear();

      navigate(getSafeRedirectPath(searchParams.get("next")), {
        replace: true,
      });
    },
    onError: (error) => {
      const message = getLoginErrorMessage(
        error,
        "No se pudo completar la operación. Inténtalo de nuevo.",
      );

      setError("root.server", {
        type: "server",
        message,
      });
      setFocus("password");
    },
  });

  function onSubmit(values: LoginFormValues) {
    if (mutation.isPending) {
      return;
    }

    clearErrors("root.server");
    mutation.mutate(values);
  }

  return (
    <div className="flex min-h-svh flex-col bg-background font-sans text-foreground">
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 py-10">
        <div className="space-y-8">
          <PageHeader
            title="Iniciar sesión"
            description="Accede con tu cuenta para gestionar la caja y las ventas del gimnasio."
          />

          <Card className="mx-auto w-full max-w-md">
            <CardHeader>
              <div className="mb-1 flex items-center gap-2 text-muted-foreground">
                <ShieldCheck className="size-4" aria-hidden="true" />
                <span className="text-xs font-medium">Acceso al sistema</span>
              </div>
              <CardTitle as="h2" className="text-xl">Bienvenido de nuevo</CardTitle>
              <CardDescription>
                Ingresa tu correo y contraseña para comenzar a operar.
              </CardDescription>
            </CardHeader>

            <form id="login-form" onSubmit={handleSubmit(onSubmit)} noValidate>
              <CardContent className="space-y-5">
                {sessionExpired && !mutation.isError ? (
                  <Alert variant="info" role="alert">
                    <Info />
                    <AlertTitle>Sesión expirada</AlertTitle>
                    <AlertDescription>{SESSION_EXPIRED_MESSAGE}</AlertDescription>
                  </Alert>
                ) : null}

                <FormField
                  id="login-email"
                  label="Correo electrónico"
                  icon={Mail}
                  error={errors.email?.message}
                >
                  {(field) => (
                    <Input
                      {...field}
                      type="email"
                      autoComplete="email"
                      placeholder="tu@fitium.app"
                      readOnly={mutation.isPending}
                      autoFocus
                      {...register("email")}
                    />
                  )}
                </FormField>

                <PasswordField
                  id="login-password"
                  label="Contraseña"
                  icon={LockKeyhole}
                  error={errors.password?.message}
                  autoComplete="current-password"
                  placeholder="Tu contraseña"
                  readOnly={mutation.isPending}
                  toggleDisabled={mutation.isPending}
                  {...register("password")}
                />

                <FormErrorAlert
                  title="No pudimos iniciar sesión"
                  message={errors.root?.server?.message}
                />
              </CardContent>
            </form>

            <CardFooter className="flex-col items-stretch gap-3">
              <SubmitButton
                form="login-form"
                size="lg"
                pending={mutation.isPending || isSubmitting}
                label="Entrar"
                pendingLabel="Iniciando sesión…"
                icon={LogIn}
              />
              <p className="text-center text-xs text-muted-foreground">
                Tu sesión se mantiene de forma segura en este dispositivo.
              </p>
            </CardFooter>
          </Card>
        </div>
      </main>
    </div>
  );
}

export { Login };
