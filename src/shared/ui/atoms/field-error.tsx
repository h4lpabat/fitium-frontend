import type * as React from "react";

import { cn } from "@/shared/utils/utils";

type FieldErrorProps = {
  /**
   * Id del mensaje; el control lo referencia en `aria-describedby`.
   * Convención: `<id del control>-error` (la aplica `FormField`).
   */
  id: string;
  message?: React.ReactNode;
  /**
   * `role="alert"` (por defecto). Pon `false` solo si otro elemento ya anuncia
   * el mismo error (p. ej. un resumen de errores con `role="alert"`).
   */
  announce?: boolean;
  className?: string;
};

/**
 * Mensaje de error de un campo.
 *
 * Decisión de accesibilidad: además de enlazarse por `aria-describedby`, lleva
 * `role="alert"`. Con react-hook-form, `handleSubmit` enfoca el primer campo
 * inválido ANTES de que React pinte `aria-invalid` y el mensaje, así que al
 * recibir el foco el lector lee el campo sin el error; solo `describedby`
 * dejaría el error mudo justo al enviar. El `role="alert"` lo anuncia una vez
 * al aparecer; al volver a enfocar el campo más tarde se lee como descripción
 * (no hay doble anuncio simultáneo). Con varios errores se anuncian en orden,
 * que es la lista de lo que hay que corregir.
 */
function FieldError({ id, message, announce = true, className }: FieldErrorProps) {
  if (message == null || message === "" || message === false) {
    return null;
  }

  return (
    <p
      id={id}
      role={announce ? "alert" : undefined}
      className={cn("text-xs font-medium text-destructive", className)}
    >
      {message}
    </p>
  );
}

export { FieldError };
export type { FieldErrorProps };
