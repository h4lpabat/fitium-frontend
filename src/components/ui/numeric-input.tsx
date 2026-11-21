import * as React from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const integerFormatter = new Intl.NumberFormat("es-CO", {
  maximumFractionDigits: 0,
});

type NumericInputProps = Omit<
  React.ComponentProps<"input">,
  "type" | "value" | "onChange"
> & {
  value: number | null | undefined;
  onValueChange: (value: number | undefined) => void;
};

// Muestra decimales solo si el valor los tiene: así un importe con centavos
// nunca se ve truncado en silencio al salir del campo.
const fractionalFormatter = new Intl.NumberFormat("es-CO", {
  maximumFractionDigits: 2,
});

function formatNumericValue(value: number | null | undefined) {
  if (value == null || !Number.isFinite(value)) {
    return "";
  }

  return Number.isInteger(value)
    ? integerFormatter.format(value)
    : fractionalFormatter.format(value);
}

function isValidAmount(value: number | null | undefined) {
  return value == null || Number.isSafeInteger(value);
}

// Conserva solo dígitos y separadores ("." o ","); letras, espacios, "$" y
// signos se descartan.
function sanitizeNumericText(text: string) {
  return text.replace(/[^\d.,]/g, "");
}

// Miles válidos en COP: 1-3 dígitos y luego grupos de exactamente 3 con el
// mismo separador ("45.000", "1.500.000", "45,000").
const THOUSANDS_PATTERN = /^\d{1,3}(?:([.,])\d{3})(?:\1\d{3})*$/;
// Separador seguido de 1 o 2 dígitos al final: notación de centavos.
const CENTS_TAIL_PATTERN = /[.,](\d{1,2})$/;

/**
 * Interpreta el texto como pesos COP sin concatenar nunca los centavos.
 *
 * - "" → undefined.
 * - Sin separadores o con miles válidos → entero ("1.500.000" → 1500000).
 * - Con centavos ("4500,50", "1500.5", "150.000,50") → el valor real con
 *   decimales (4500.5, 1500.5, 150000.5). No se redondea: los esquemas zod de
 *   las páginas usan `.int()` y muestran "sin centavos", y el campo queda con
 *   aria-invalid.
 * - Agrupación ambigua ("1.500,000", "1500.000") → NaN: se rechaza en vez de
 *   adivinar si son miles o decimales.
 */
function parseNumericValue(value: string) {
  // Un separador final ("45.") es un estado intermedio al teclear "45.000".
  const text = sanitizeNumericText(value).replace(/[.,]+$/, "");

  if (!text) {
    return undefined;
  }

  if (!/[.,]/.test(text) || THOUSANDS_PATTERN.test(text)) {
    const parsed = Number(text.replace(/[.,]/g, ""));

    return Number.isSafeInteger(parsed) ? parsed : undefined;
  }

  const centsTail = CENTS_TAIL_PATTERN.exec(text);

  if (centsTail) {
    const integerPart = text.slice(0, centsTail.index).replace(/[.,]/g, "");
    const parsed = Number(`${integerPart || "0"}.${centsTail[1]}`);

    return Number.isFinite(parsed) ? parsed : undefined;
  }

  return Number.NaN;
}

function NumericInput({
  value,
  onValueChange,
  className,
  onFocus,
  onBlur,
  ...props
}: NumericInputProps) {
  const [isFocused, setIsFocused] = React.useState(false);
  const [draft, setDraft] = React.useState("");

  return (
    <Input
      {...props}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      aria-invalid={
        props["aria-invalid"] ?? (isValidAmount(value) ? undefined : true)
      }
      className={cn("tabular-nums", className)}
      value={
        isFocused || Number.isNaN(value) ? draft : formatNumericValue(value)
      }
      onFocus={(event) => {
        setIsFocused(true);
        // Un texto rechazado (NaN) se conserva tal cual para poder corregirlo.
        if (!Number.isNaN(value)) {
          setDraft(formatNumericValue(value));
        }
        onFocus?.(event);
      }}
      onChange={(event) => {
        const nextValue = parseNumericValue(event.target.value);

        setDraft(sanitizeNumericText(event.target.value));
        onValueChange(nextValue);
      }}
      onBlur={(event) => {
        setIsFocused(false);
        onBlur?.(event);
      }}
    />
  );
}

export { NumericInput };
