import { getApiErrorMessage, http, type ApiResponse } from "@/shared/api/http";

import type { SelectablePaymentMethod } from "../types/payment-method";
import type {
  CreateCashSaleInput,
  CreateInstallmentsSaleInput,
} from "../types/sale-cart";
import {
  parseCreatedSaleResponse,
  type CreatedSaleOutput,
} from "./create-sale-response";
import { getRegisterPaymentErrorCode } from "./register-payment.api";
import type { PaymentMethod } from "./register-payment-response";

/**
 * What the charge screen sends: the endpoint depends on the payment type.
 * New sales use the default (cash or transfer); `StoredCreateSaleRequest`
 * widens it to read attempts saved before card was withdrawn.
 */
export type CreateSaleRequest<Method extends PaymentMethod = SelectablePaymentMethod> =
  | { paymentType: "CASH"; body: CreateCashSaleInput<Method> }
  | { paymentType: "INSTALLMENTS"; body: CreateInstallmentsSaleInput<Method> };

/** A sale request read back from storage: it may predate card's withdrawal. */
export type StoredCreateSaleRequest = CreateSaleRequest<PaymentMethod>;

/**
 * Error codes of `POST /sales/*` on backend master (`SaleErrorCode` plus the
 * stock code of `applyStockDelta`). A rejected sale is rolled back whole.
 */
export const CREATE_SALE_ERROR_MESSAGES = {
  SALE_CASH_REGISTER_NOT_OPEN:
    "No hay una caja abierta (puede que la hayan cerrado), así que la venta no se registró. Abre la caja e inténtalo de nuevo.",
  SALE_PRODUCT_NOT_FOUND:
    "Uno de los productos ya no existe. Revisa el carrito actualizado; la venta no se registró.",
  SALE_PRODUCT_INACTIVE:
    "Uno de los productos fue desactivado. Revisa el carrito actualizado; la venta no se registró.",
  INVENTORY_INSUFFICIENT_STOCK:
    "No alcanza el stock de uno de los productos (puede que se haya vendido mientras cobrabas). Revisa el carrito actualizado; la venta no se registró.",
  SALE_PLAN_NOT_FOUND:
    "El plan de la venta ya no existe. Revisa el carrito actualizado; la venta no se registró.",
  SALE_PLAN_INACTIVE:
    "El plan de la venta fue desactivado. Revisa el carrito actualizado; la venta no se registró.",
  SALE_TOTAL_OUT_OF_RANGE:
    "El total de la venta está fuera del rango permitido. Quita productos o divide la venta; no se registró nada.",
  SALE_INITIAL_PAYMENT_NOT_LESS_THAN_TOTAL:
    "El abono debe ser menor que el total actual de la venta. Si el cliente paga todo, elige Contado.",
  SALE_CUSTOMER_NOT_FOUND:
    "No encontramos al cliente elegido. Selecciónalo de nuevo; la venta no se registró.",
  SALE_CUSTOMER_INACTIVE:
    "El cliente elegido está inactivo y no se le puede vender. Elige otro cliente; la venta no se registró.",
  SALE_CUSTOMER_REQUIRED_FOR_PLAN:
    "Una venta con plan necesita un cliente. Selecciónalo e inténtalo de nuevo.",
  SALE_INVALID_ITEMS:
    "El carrito tiene líneas no válidas. Vuelve a la venta, revísalo e inténtalo de nuevo.",
  IDEMPOTENCY_KEY_REUSED:
    "Este cobro ya se usó para otra venta distinta, así que no se registró nada nuevo. Revisa las ventas de hoy antes de volver a cobrar.",
} as const;

export type CreateSaleErrorCode = keyof typeof CREATE_SALE_ERROR_MESSAGES;

/** Refusals caused by the catalog changing since it was read. */
const CATALOG_CHANGED_ERROR_CODES: ReadonlySet<string> = new Set<CreateSaleErrorCode>([
  "SALE_PRODUCT_NOT_FOUND",
  "SALE_PRODUCT_INACTIVE",
  "INVENTORY_INSUFFICIENT_STOCK",
  "SALE_PLAN_NOT_FOUND",
  "SALE_PLAN_INACTIVE",
]);

const CREATE_SALE_FALLBACK_MESSAGE =
  "No se pudo registrar la venta. Inténtalo de nuevo.";

function isCreateSaleErrorCode(code: string): code is CreateSaleErrorCode {
  return Object.hasOwn(CREATE_SALE_ERROR_MESSAGES, code);
}

/** Header of the attempt's key: same key and payload → the original sale. */
export const IDEMPOTENCY_KEY_HEADER = "Idempotency-Key";

/**
 * Registers the sale in the given open register. Only ids, quantities, the
 * customer and the payment are sent: the server computes total and balance
 * with its current prices. `idempotencyKey` identifies the charge attempt:
 * re-sending the same attempt with the same key returns the sale already
 * registered instead of a second one (an older server ignores the header).
 */
export async function createSale(
  request: CreateSaleRequest,
  idempotencyKey: string,
): Promise<CreatedSaleOutput> {
  const path = request.paymentType === "CASH" ? "/sales/cash" : "/sales/installments";
  const response = await http.post<ApiResponse<unknown>>(path, request.body, {
    headers: { [IDEMPOTENCY_KEY_HEADER]: idempotencyKey },
  });

  return parseCreatedSaleResponse(response.data?.data);
}

export function getCreateSaleErrorCode(error: unknown): string | null {
  return getRegisterPaymentErrorCode(error);
}

export function isCatalogChangedSaleError(error: unknown): boolean {
  const code = getCreateSaleErrorCode(error);

  return code !== null && CATALOG_CHANGED_ERROR_CODES.has(code);
}

export function getCreateSaleErrorMessage(
  error: unknown,
  fallback = CREATE_SALE_FALLBACK_MESSAGE,
): string {
  const code = getCreateSaleErrorCode(error);

  if (code !== null && isCreateSaleErrorCode(code)) {
    return CREATE_SALE_ERROR_MESSAGES[code];
  }

  return getApiErrorMessage(error, fallback);
}
