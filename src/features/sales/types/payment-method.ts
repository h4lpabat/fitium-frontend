import z from "zod";

import type { PaymentMethod } from "../api/register-payment-response";

/**
 * Methods a cashier may choose for a new sale or payment. The backend
 * refuses CARD on `POST /sales/*` and `POST /payments`; CARD stays in
 * `PAYMENT_METHODS` only to read historical sales and payments.
 */
export const SELECTABLE_PAYMENT_METHODS = ["CASH", "TRANSFER"] as const satisfies readonly PaymentMethod[];

export type SelectablePaymentMethod = (typeof SELECTABLE_PAYMENT_METHODS)[number];

const WITHDRAWN_CARD_MESSAGE =
  "El pago con tarjeta ya no se acepta. Elige Efectivo o Transferencia.";
const MISSING_METHOD_MESSAGE = "Elige cómo paga el cliente.";

/** Form rule for the method of a new sale or payment. */
export function createSelectablePaymentMethodSchema() {
  return z.enum(SELECTABLE_PAYMENT_METHODS, {
    error: (issue) => (issue.input === "CARD" ? WITHDRAWN_CARD_MESSAGE : MISSING_METHOD_MESSAGE),
  });
}
