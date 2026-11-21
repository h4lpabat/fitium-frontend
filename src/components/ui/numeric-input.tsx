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

function formatNumericValue(value: number | null | undefined) {
  if (value == null || !Number.isFinite(value)) {
    return "";
  }

  return integerFormatter.format(Math.trunc(value));
}

function parseNumericValue(value: string) {
  // Acepta "15.000", "15,000", "15000" y variantes separadas por espacios.
  // Primero se descartan los separadores de miles y luego se conservan los
  // dígitos, de modo que el resultado no dependa del idioma de Windows.
  const digits = value.replace(/[^\d]/g, "");

  if (!digits) {
    return undefined;
  }

  const parsed = Number(digits);

  return Number.isSafeInteger(parsed) ? parsed : undefined;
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
      className={cn("tabular-nums", className)}
      value={isFocused ? draft : formatNumericValue(value)}
      onFocus={(event) => {
        setIsFocused(true);
        setDraft(formatNumericValue(value));
        onFocus?.(event);
      }}
      onChange={(event) => {
        const nextValue = parseNumericValue(event.target.value);

        setDraft(event.target.value.replace(/[^\d]/g, ""));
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
