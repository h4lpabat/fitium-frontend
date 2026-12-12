import z from "zod";

import { formatCurrency } from "@/shared/utils/format";

import {
  createSelectablePaymentMethodSchema,
  type SelectablePaymentMethod,
} from "./payment-method";

/**
 * Payment form. The amount rules are the backend ones (`CreatePaymentSchema`
 * and the use case): whole pesos, above zero and not above the pending
 * balance. The server checks the balance again with the sale locked, so a
 * payment registered meanwhile by someone else is still refused there.
 */
export function createRegisterPaymentFormSchema(pendingBalance: number) {
  return z.object({
    // NumericInput yields undefined when empty and NaN for unclear text.
    amount: z
      .number({
        error: (issue) =>
          issue.input === undefined || issue.input === null
            ? "Escribe el monto del abono."
            : "Escribe un monto válido en pesos enteros, sin centavos.",
      })
      .int("El abono debe ser en pesos enteros, sin centavos.")
      .positive("El abono debe ser mayor que cero.")
      .max(
        pendingBalance,
        `El abono no puede superar el saldo pendiente (${formatCurrency(pendingBalance)}).`,
      )
      .optional()
      .refine((amount) => amount !== undefined, "Escribe el monto del abono."),
    method: createSelectablePaymentMethodSchema(),
  });
}

export type RegisterPaymentFormValues = {
  amount?: number;
  method: SelectablePaymentMethod;
};

export const EMPTY_REGISTER_PAYMENT_FORM_VALUES: RegisterPaymentFormValues = {
  amount: undefined,
  method: "CASH",
};
