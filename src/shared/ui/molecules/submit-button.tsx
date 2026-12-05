import { Loader2, type LucideIcon } from "lucide-react";
import type * as React from "react";

import { Button } from "@/shared/ui/atoms/button";
import { cn } from "@/shared/utils/utils";

type SubmitButtonProps = Omit<
  React.ComponentProps<typeof Button>,
  "children" | "type" | "asChild"
> & {
  /**
   * Envío en curso: muestra el spinner, atenúa el botón y bloquea nuevos
   * envíos. Pasa `mutation.isPending || formState.isSubmitting`: con solo
   * `isPending`, un doble clic durante la validación asíncrona del resolver
   * enviaría dos veces.
   */
  pending: boolean;
  label: React.ReactNode;
  /** Texto mientras se envía. Por defecto "Guardando…". */
  pendingLabel?: React.ReactNode;
  icon?: LucideIcon;
};

/**
 * Botón de envío de formulario.
 *
 * Con `pending` no usa `disabled` (el foco caería al `<body>` y el lector
 * perdería el contexto): usa `aria-disabled` y cancela el clic, lo que también
 * bloquea el envío implícito con Enter (el navegador lo dispara como un clic
 * sobre este botón). `disabled` sigue disponible para "faltan datos".
 */
function SubmitButton({
  pending,
  label,
  pendingLabel = "Guardando…",
  icon: Icon,
  variant = "default",
  onClick,
  className,
  ...props
}: SubmitButtonProps) {
  return (
    <Button
      {...props}
      type="submit"
      variant={variant}
      aria-disabled={pending ? true : undefined}
      aria-busy={pending ? true : undefined}
      className={cn(
        "aria-disabled:cursor-not-allowed aria-disabled:opacity-50",
        className,
      )}
      onClick={(event) => {
        if (pending) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
      }}
    >
      {pending ? (
        <Loader2
          className="animate-spin"
          aria-hidden="true"
          data-icon="inline-start"
        />
      ) : Icon ? (
        <Icon aria-hidden="true" data-icon="inline-start" />
      ) : null}
      {pending ? pendingLabel : label}
    </Button>
  );
}

export { SubmitButton };
export type { SubmitButtonProps };
