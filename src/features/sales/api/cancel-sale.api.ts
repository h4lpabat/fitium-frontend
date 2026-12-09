import axios from "axios";

import { getApiErrorMessage, http, type ApiResponse } from "@/shared/api/http";

import { parseSaleDetailResponse, type SaleDetailOutput } from "./sale-response";

/**
 * Error codes of `POST /sales/:id/cancel` on backend master
 * (`SaleErrorCode`): 409 for the conflicts, 400 for an invalid reason and
 * 404 for an unknown sale.
 */
export type CancelSaleErrorCode =
  | "SALE_CASH_REGISTER_CLOSED"
  | "SALE_ALREADY_CANCELLED"
  | "SALE_HAS_LATER_MEMBERSHIP"
  | "SALE_INVALID_CANCELLATION_REASON"
  | "SALE_NOT_FOUND";

/** User-facing explanation of each cancellation error. */
export const CANCEL_SALE_ERROR_MESSAGES: Record<CancelSaleErrorCode, string> = {
  SALE_CASH_REGISTER_CLOSED:
    "La caja en la que se registró esta venta ya se cerró, así que ya no se puede anular. La venta no cambió.",
  SALE_ALREADY_CANCELLED:
    "Esta venta ya estaba anulada. Vuelve al detalle para ver quién la anuló y por qué.",
  // Backend rule: a still-running membership of this sale has a membership of
  // another, not cancelled sale chained after it (starting on or after its end).
  SALE_HAS_LATER_MEMBERSHIP:
    "El cliente tiene la membresía de otra venta más reciente que empieza después de la de esta venta. Para no dejarlo sin acceso entre medio, anula primero esa venta y después esta.",
  SALE_INVALID_CANCELLATION_REASON:
    "Revisa el motivo: debe tener entre 3 y 255 caracteres y solo texto normal.",
  SALE_NOT_FOUND:
    "No encontramos esta venta. Puede que ya no exista; búscala en la lista de ventas.",
};

const CANCEL_SALE_FALLBACK_MESSAGE =
  "No se pudo anular la venta. Inténtalo de nuevo.";

function isCancelSaleErrorCode(code: string): code is CancelSaleErrorCode {
  return Object.hasOwn(CANCEL_SALE_ERROR_MESSAGES, code);
}

/**
 * Cancels a sale. The backend answers 200 with the full cancelled sale (same
 * shape as `GET /sales/:id`): products back in stock, running memberships
 * cancelled and payments kept as history.
 */
export async function cancelSale(
  saleId: string,
  reason: string,
): Promise<SaleDetailOutput> {
  const response = await http.post<ApiResponse<unknown>>(
    `/sales/${encodeURIComponent(saleId)}/cancel`,
    { reason },
  );

  return parseSaleDetailResponse(response.data.data);
}

/** Backend error code of a failed request, or `null` if it has none. */
export function getCancelSaleErrorCode(error: unknown): string | null {
  if (!axios.isAxiosError<ApiResponse<unknown>>(error)) {
    return null;
  }

  const code = error.response?.data?.code;

  return typeof code === "string" && code ? code : null;
}

/**
 * Sale to cancel first after a `SALE_HAS_LATER_MEMBERSHIP` refusal: the
 * backend sends it in `details.laterSaleId`. `null` for any other error.
 */
export function getCancelSaleLaterSaleId(error: unknown): string | null {
  if (
    getCancelSaleErrorCode(error) !== "SALE_HAS_LATER_MEMBERSHIP" ||
    !axios.isAxiosError<ApiResponse<unknown> & { details?: unknown }>(error)
  ) {
    return null;
  }

  const details = error.response?.data?.details;
  const laterSaleId =
    typeof details === "object" && details !== null && "laterSaleId" in details
      ? details.laterSaleId
      : null;

  return typeof laterSaleId === "string" && laterSaleId ? laterSaleId : null;
}

export function getCancelSaleErrorMessage(
  error: unknown,
  fallback = CANCEL_SALE_FALLBACK_MESSAGE,
): string {
  const code = getCancelSaleErrorCode(error);

  if (code !== null && isCancelSaleErrorCode(code)) {
    return CANCEL_SALE_ERROR_MESSAGES[code];
  }

  return getApiErrorMessage(error, fallback);
}
