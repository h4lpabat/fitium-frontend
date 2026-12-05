import { z } from "zod";

import { formatCurrency, roundCurrency } from "@/shared/utils/format";

const MIN_COUNTED_AMOUNT = 0;
const MAX_COUNTED_AMOUNT = 99_999_999;

function isNonNegativeAmount(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

const countedAmountSchema = z
  .number({
    error: (issue) =>
      issue.input === undefined || issue.input === null
        ? "Ingresa el monto contado."
        : "Escribe un monto contado válido en pesos enteros, sin centavos.",
  })
  .int("El monto debe ser en pesos enteros, sin centavos.")
  .min(
    MIN_COUNTED_AMOUNT,
    `El monto mínimo para cerrar caja es ${formatCurrency(MIN_COUNTED_AMOUNT)}.`,
  )
  .max(
    MAX_COUNTED_AMOUNT,
    `El monto contado no puede superar ${formatCurrency(MAX_COUNTED_AMOUNT)}.`,
  );

export const closeCashRegisterSchema = z.object({
  countedAmount: countedAmountSchema,
});

export type CloseCashRegisterFormValues = z.infer<
  typeof closeCashRegisterSchema
>;

/** Same schema as the submit: a calculation or preview only exists for a valid value. */
export function toValidCountedAmount(value: unknown): number | null {
  const parsedAmount = countedAmountSchema.safeParse(value);
  return parsedAmount.success ? parsedAmount.data : null;
}

/** Stored amount from the server, or `null` when it is missing or invalid. */
export function readStoredAmount(value: unknown): number | null {
  return isNonNegativeAmount(value) ? roundCurrency(value) : null;
}

export function getAmountDifference(
  amount: number | null,
  expectedAmount: number | null,
) {
  return amount !== null && expectedAmount !== null
    ? roundCurrency(amount - expectedAmount)
    : null;
}
