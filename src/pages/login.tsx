import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Eye,
  EyeOff,
  Info,
  LockKeyhole,
  LogIn,
  Mail,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";

import { getLoginErrorMessage, login } from "@/api/auth.api";
import { getApiErrorMessage, SESSION_EXPIRED_MESSAGE } from "@/api/http";
import { PageHeader } from "@/components/page-header";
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
  Input,
  Label,
  Spinner,
} from "@/components/ui";
import { cn } from "@/lib/utils";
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
  const [showPassword, setShowPassword] = useState(false);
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
      toast.error("No se pudo iniciar sesión", { description: message });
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
              <CardTitle className="text-xl">Bienvenido de nuevo</CardTitle>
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

                <div className="space-y-2">
                  <Label htmlFor="login-email">Correo electrónico</Label>
                  <div className="relative">
                    <Mail
                      className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <Input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      placeholder="tu@fitium.app"
                      className="pl-9"
                      aria-invalid={errors.email ? true : undefined}
                      aria-describedby={
                        errors.email ? "login-email-error" : undefined
                      }
                      readOnly={mutation.isPending}
                      autoFocus
                      {...register("email")}
                    />
                  </div>
                  {errors.email ? (
                    <p
                      id="login-email-error"
                      role="alert"
                      className="text-xs font-medium text-destructive"
                    >
                      {errors.email.message}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="login-password">Contraseña</Label>
                  <div className="relative">
                    <LockKeyhole
                      className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <Input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="Tu contraseña"
                      className="pr-10 pl-9"
                      aria-invalid={errors.password ? true : undefined}
                      aria-describedby={
                        errors.password ? "login-password-error" : undefined
                      }
                      readOnly={mutation.isPending}
                      {...register("password")}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="absolute top-1/2 right-1.5 -translate-y-1/2 text-muted-foreground hover:bg-transparent"
                      onClick={() => setShowPassword((current) => !current)}
                      aria-label={
                        showPassword
                          ? "Ocultar contraseña"
                          : "Mostrar contraseña"
                      }
                      aria-pressed={showPassword}
                      disabled={mutation.isPending}
                    >
                      {showPassword ? <EyeOff /> : <Eye />}
                    </Button>
                  </div>
                  {errors.password ? (
                    <p
                      id="login-password-error"
                      role="alert"
                      className="text-xs font-medium text-destructive"
                    >
                      {errors.password.message}
                    </p>
                  ) : null}
                </div>

                {mutation.isError ? (
                  <Alert variant="destructive">
                    <TriangleAlert />
                    <AlertTitle>No pudimos iniciar sesión</AlertTitle>
                    <AlertDescription>
                      {getApiErrorMessage(
                        mutation.error,
                        "Verifica tus datos e inténtalo de nuevo.",
                      )}
                    </AlertDescription>
                  </Alert>
                ) : null}
              </CardContent>
            </form>

            <CardFooter className="flex-col items-stretch gap-3">
              <Button
                form="login-form"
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
                  <LogIn />
                )}
                {mutation.isPending ? "Iniciando sesión…" : "Entrar"}
              </Button>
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
