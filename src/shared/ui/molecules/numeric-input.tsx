import * as React from "react";

import { Input } from "@/shared/ui/atoms/input";
import { cn } from "@/shared/utils/utils";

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
// El primer grupo no puede empezar en cero ("0.500" no es 500).
const THOUSANDS_PATTERN = /^[1-9]\d{0,2}(?:([.,])\d{3})(?:\1\d{3})*$/;
/**
 * Interpreta el texto como pesos COP enteros. Nunca adivina: si el texto no es
 * inequívocamente un entero, entrega NaN (inválido) y el campo conserva el
 * texto tal cual para corregirlo.
 *
 * - "" → undefined (vacío).
 * - Texto que termina en separador ("45.", "4500,") → NaN.
 * - Sin separadores o con miles válidos → entero ("1.500.000" → 1500000).
 * - Cualquier parte decimal, incluidos ceros ("45.00", "4500,50",
 *   "1.500.00", "150.000,00") → NaN: "45.00" podría ser 45 o un 45.000 mal
 *   escrito, y un importe 1.000 veces menor no debe pasar como válido.
 * - Agrupación ambigua ("1.500,000", "1500.000") → NaN.
 * - Entero que excede el máximo seguro → NaN (no vacío).
 */
function parseNumericValue(value: string) {
  const text = sanitizeNumericText(value);

  if (!text) {
    return undefined;
  }

  // Un separador final ("45.", "4500,") es ambiguo: no se adivina.
  if (/[.,]$/.test(text)) {
    return Number.NaN;
  }

  if (!/[.,]/.test(text) || THOUSANDS_PATTERN.test(text)) {
    const parsed = Number(text.replace(/[.,]/g, ""));

    return Number.isSafeInteger(parsed) ? parsed : Number.NaN;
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
  // El valor ya estaba marcado inválido al entrar al campo: se mantiene la
  // marca mientras se corrige y se retira en cuanto el valor es válido.
  const [isCorrecting, setIsCorrecting] = React.useState(false);

  // Mientras se teclea, los pasos intermedios ("45." camino de "45.000") no
  // se marcan inválidos para no parpadear: la marca aparece al salir del
  // campo. El valor entregado sigue siendo NaN en esos pasos, y un
  // `aria-invalid` explícito (error del formulario al enviar) manda siempre.
  const showInvalid =
    !isValidAmount(value) && (!isFocused || isCorrecting);

  return (
    <Input
      {...props}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      aria-invalid={props["aria-invalid"] ?? (showInvalid ? true : undefined)}
      className={cn("tabular-nums", className)}
      value={
        isFocused || Number.isNaN(value) ? draft : formatNumericValue(value)
      }
      onFocus={(event) => {
        setIsFocused(true);
        setIsCorrecting(!isValidAmount(value));
        // Un texto rechazado (NaN) se conserva tal cual para poder corregirlo.
        if (!Number.isNaN(value)) {
          setDraft(formatNumericValue(value));
        }
        onFocus?.(event);
      }}
      onChange={(event) => {
        const nextValue = parseNumericValue(event.target.value);

        setDraft(sanitizeNumericText(event.target.value));
        if (isValidAmount(nextValue)) {
          setIsCorrecting(false);
        }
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
