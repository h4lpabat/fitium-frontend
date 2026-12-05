import { TriangleAlert } from "lucide-react";

import { getApiErrorMessage } from "@/shared/api/http";
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui/organisms/alert";

type FormErrorAlertProps = {
  title: string;
  /** Error de la mutación (`mutation.error`); se traduce con `getApiErrorMessage`. */
  error?: unknown;
  /** Mensaje ya listo (p. ej. `errors.root?.server?.message`). Tiene prioridad. */
  message?: string;
  /** Texto si el error no trae un mensaje útil. */
  fallback?: string;
  className?: string;
};

/**
 * Alerta de error del servidor dentro de un formulario. No renderiza nada si
 * no hay `message` ni `error`. El rol lo pone `Alert` (`role="alert"`).
 */
function FormErrorAlert({
  title,
  error,
  message,
  fallback,
  className,
}: FormErrorAlertProps) {
  const text = message || (error != null ? getApiErrorMessage(error, fallback) : "");

  if (!text) {
    return null;
  }

  return (
    <Alert variant="destructive" className={className}>
      <TriangleAlert aria-hidden="true" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{text}</AlertDescription>
    </Alert>
  );
}

export { FormErrorAlert };
export type { FormErrorAlertProps };
