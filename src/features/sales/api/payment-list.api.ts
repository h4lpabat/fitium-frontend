import { http, type ApiResponse } from "@/shared/api/http";

import {
  parsePaymentsListResponse,
  type PaymentListItemOutput,
} from "./payment-list-response";

/**
 * Query params accepted by `GET /payments` (backend `FindAllPaymentsSchema`,
 * a strict object: any other param is rejected with 400). The endpoint is not
 * paginated. Dates are Bogota calendar days (`YYYY-MM-DD`).
 */
export type PaymentListFilters = {
  cashRegisterId?: string;
  saleId?: string;
  startDate?: string;
  endDate?: string;
};

/** Every payment matching the filters (`GET /payments`), validated. */
export async function getPayments(
  filters: PaymentListFilters,
  signal?: AbortSignal,
): Promise<PaymentListItemOutput[]> {
  const response = await http.get<ApiResponse<unknown>>("/payments", {
    params: filters,
    signal,
  });

  return parsePaymentsListResponse(response.data.data);
}
