import type * as React from "react";

import { cn } from "@/shared/utils/utils";

type ValuePreviewProps = {
  /** Opcional: dentro de `FormField`/`NumericField` el id lo pone el campo. */
  id?: string;
  /** Valor ya formateado (`formatCurrency(n)`, "12 unidades"); `null` = vacío. */
  value: React.ReactNode | null | undefined;
  /** Texto cuando no hay valor. Sin él, no se renderiza nada. */
  emptyText?: React.ReactNode;
  /** Prefijo del valor. Por defecto "Se guardará:". */
  label?: React.ReactNode;
  className?: string;
};

/**
 * Vista previa de cómo se interpretará un valor ("Se guardará: $ 45.000").
 * No es una región `aria-live`: cambiaría en cada pulsación. `NumericField`
 * la anuncia aparte al salir del campo.
 */
function ValuePreview({
  id,
  value,
  emptyText,
  label = "Se guardará:",
  className,
}: ValuePreviewProps) {
  const hasValue = value != null && value !== "" && value !== false;

  if (!hasValue && emptyText == null) {
    return null;
  }

  return (
    <p id={id} className={cn("text-xs text-muted-foreground", className)}>
      {hasValue ? (
        <>
          {label}{" "}
          <span className="font-medium text-foreground tabular-nums">
            {value}
          </span>
        </>
      ) : (
        emptyText
      )}
    </p>
  );
}

export { ValuePreview };
export type { ValuePreviewProps };
