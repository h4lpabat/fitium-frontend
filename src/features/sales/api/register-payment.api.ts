import axios from "axios";

import { getApiErrorMessage, http, type ApiResponse } from "@/shared/api/http";

import type { SelectablePaymentMethod } from "../types/payment-method";
import {
  parseRegisterPaymentResponse,
  type RegisterPaymentOutput,
} from "./register-payment-response";

/** Body of `POST /payments`: a payment towards an installments sale. */
export type RegisterPaymentInput = {
  saleId: string;
  /** Whole pesos, greater than zero and not above the pending balance. */
  amount: number;
  /** A new payment only takes cash or transfer (the server refuses CARD). */
  method: SelectablePaymentMethod;
};

/**
 * Error codes of `POST /payments` on backend master (`PaymentErrorCode`):
 * 409 for the conflicts, 404 for an unknown sale and 400 (validation kind)
 * when the amount is above the pending balance.
 */
export type RegisterPaymentErrorCode =
  | "PAYMENT_CASH_REGISTER_NOT_OPEN"
  | "PAYMENT_SALE_NOT_FOUND"
  | "PAYMENT_SALE_NOT_INSTALLMENTS"
  | "PAYMENT_SALE_CANCELLED"
  | "PAYMENT_SALE_ALREADY_PAID"
  | "PAYMENT_AMOUNT_EXCEEDS_BALANCE"
  | "IDEMPOTENCY_KEY_REUSED";

/** User-facing explanation of each payment error. */
export const REGISTER_PAYMENT_ERROR_MESSAGES: Record<
  RegisterPaymentErrorCode,
  string
> = {
  PAYMENT_CASH_REGISTER_NOT_OPEN:
    "No hay una caja abierta, así que el abono no se registró. Abre la caja e inténtalo de nuevo.",
  PAYMENT_SALE_NOT_FOUND:
    "No encontramos esta venta. Puede que ya no exista; búscala en la lista de ventas.",
  PAYMENT_SALE_NOT_INSTALLMENTS:
    "Esta venta se pagó de contado, así que no admite abonos. No se registró ningún pago.",
  PAYMENT_SALE_CANCELLED:
    "Esta venta está anulada, así que ya no admite abonos. No se registró ningún pago.",
  PAYMENT_SALE_ALREADY_PAID:
    "Esta venta ya quedó pagada (puede que alguien haya registrado otro abono). No se registró ningún pago.",
  PAYMENT_AMOUNT_EXCEEDS_BALANCE:
    "El monto supera el saldo pendiente actual de la venta (puede que alguien haya registrado otro abono). Revisa el saldo actualizado y escribe un monto menor.",
  IDEMPOTENCY_KEY_REUSED:
    "Este abono ya se usó para un pago distinto, así que no se registró nada nuevo. Revisa los pagos de la venta antes de volver a intentarlo.",
};

const REGISTER_PAYMENT_FALLBACK_MESSAGE =
  "No se pudo registrar el abono. Inténtalo de nuevo.";

function isRegisterPaymentErrorCode(
  code: string,
): code is RegisterPaymentErrorCode {
  return Object.hasOwn(REGISTER_PAYMENT_ERROR_MESSAGES, code);
}

/**
 * Registers a payment in the register that is open right now (the backend
 * picks it; the client never sends it). `idempotencyKey` identifies the
 * attempt: re-sending it with the same key returns the payment already saved
 * (an older server ignores the header).
 */
export async function registerPayment(
  input: RegisterPaymentInput,
  idempotencyKey: string,
): Promise<RegisterPaymentOutput> {
  const response = await http.post<ApiResponse<unknown>>("/payments", input, {
    headers: { "Idempotency-Key": idempotencyKey },
  });

  return parseRegisterPaymentResponse(response.data.data);
}

/** Backend error code of a failed request, or `null` if it has none. */
export function getRegisterPaymentErrorCode(error: unknown): string | null {
  if (!axios.isAxiosError<ApiResponse<unknown>>(error)) {
    return null;
  }

  const code = error.response?.data?.code;

  return typeof code === "string" && code ? code : null;
}

export function getRegisterPaymentErrorMessage(
  error: unknown,
  fallback = REGISTER_PAYMENT_FALLBACK_MESSAGE,
): string {
  const code = getRegisterPaymentErrorCode(error);

  if (code !== null && isRegisterPaymentErrorCode(code)) {
    return REGISTER_PAYMENT_ERROR_MESSAGES[code];
  }

  return getApiErrorMessage(error, fallback);
}
