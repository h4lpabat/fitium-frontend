import type { LucideIcon } from "lucide-react";
import type * as React from "react";

import { FieldError } from "@/shared/ui/atoms/field-error";
import { Label } from "@/shared/ui/atoms/label";
import { cn } from "@/shared/utils/utils";

/** Props que `FormField` entrega al control para conectarlo con la etiqueta. */
type FormFieldControlProps = {
  id: string;
  "aria-invalid": true | undefined;
  "aria-describedby": string | undefined;
  /** Relleno para el icono/prefijo/trailing; combínalo con `cn()` si añades clases. */
  className: string | undefined;
};

type FormFieldProps = {
  /** Id del control. Deriva `-error`, `-help` y `-preview`. */
  id: string;
  label: React.ReactNode;
  error?: string;
  /**
   * Marca el campo como inválido aunque no haya mensaje (p. ej.
   * `fieldState.invalid` con `rules={{ required: true }}`).
   */
  invalid?: boolean;
  help?: React.ReactNode;
  /** Vista previa (normalmente `<ValuePreview />`); se envuelve con `<id>-preview`. */
  preview?: React.ReactNode;
  /** Icono decorativo a la izquierda (`pl-9`). */
  icon?: LucideIcon;
  /** Prefijo decorativo a la izquierda, p. ej. "$" (`pl-7 font-semibold`). */
  prefix?: string;
  /** Elemento a la derecha dentro del control, p. ej. un botón (`pr-10`). */
  trailing?: React.ReactNode;
  /** Ids extra para `aria-describedby` (van al final). */
  describedBy?: string | string[];
  className?: string;
  labelClassName?: string;
  children: (control: FormFieldControlProps) => React.ReactNode;
};

/**
 * Campo de formulario: etiqueta + icono/prefijo + control + ayuda + vista
 * previa + error, con `id`, `htmlFor`, `aria-invalid` y `aria-describedby`
 * conectados.
 *
 * Render-prop (no `cloneElement`): el control puede ser `Input`, `Textarea`,
 * `SelectTrigger` o `NumericInput` dentro de un `Controller`, y las props a11y
 * se ven en el JSX de la página (sin fusión oculta de props ni de `ref`, y con
 * tipos comprobados por TypeScript).
 *
 * Orden de `aria-describedby`: error, ayuda, vista previa, ids extra.
 */
function FormField({
  id,
  label,
  error,
  invalid,
  help,
  preview,
  icon: Icon,
  prefix,
  trailing,
  describedBy,
  className,
  labelClassName,
  children,
}: FormFieldProps) {
  const errorId = `${id}-error`;
  const helpId = `${id}-help`;
  const previewId = `${id}-preview`;
  const hasErrorMessage = Boolean(error);
  const hasError = hasErrorMessage || invalid === true;
  const hasHelp = help != null && help !== false && help !== "";
  const hasPreview = preview != null && preview !== false;

  const describedByIds = [
    hasErrorMessage ? errorId : null,
    hasHelp ? helpId : null,
    hasPreview ? previewId : null,
    ...(Array.isArray(describedBy) ? describedBy : [describedBy]),
  ].filter(Boolean);

  const controlClassName =
    cn(
      Icon && "pl-9",
      prefix && !Icon && "pl-7 font-semibold",
      trailing != null && "pr-10",
    ) || undefined;

  const control = children({
    id,
    "aria-invalid": hasError ? true : undefined,
    "aria-describedby": describedByIds.length
      ? describedByIds.join(" ")
      : undefined,
    className: controlClassName,
  });

  const hasAdornment = Icon != null || prefix != null || trailing != null;

  return (
    <div className={cn("space-y-2", className)}>
      <Label htmlFor={id} className={labelClassName}>
        {label}
      </Label>
      {hasAdornment ? (
        <div className="relative">
          {Icon ? (
            <Icon
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
          ) : prefix != null ? (
            <span
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm font-semibold text-muted-foreground"
              aria-hidden="true"
            >
              {prefix}
            </span>
          ) : null}
          {control}
          {trailing}
        </div>
      ) : (
        control
      )}
      {hasHelp ? (
        <p id={helpId} className="text-xs text-muted-foreground">
          {help}
        </p>
      ) : null}
      {hasPreview ? <div id={previewId}>{preview}</div> : null}
      <FieldError id={errorId} message={error} />
    </div>
  );
}

export { FormField };
export type { FormFieldControlProps, FormFieldProps };
