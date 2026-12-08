import { getApiErrorMessage, http, type ApiResponse } from "@/shared/api/http";

import type { SaleStatus } from "../types/sale";
import {
  parseSalesListResponse,
  type SalesListOutput,
  type SaleSummaryOutput,
} from "./sale-response";

/** Shown if the list is ever asked for sales without a day. */
export const MISSING_SALES_DATE_RANGE_MESSAGE =
  "Elige un día para consultar las ventas e inténtalo de nuevo.";

/** The backend caps `pageSize` at 100; pages of that size are requested. */
const SALES_LIST_PAGE_SIZE = 100;

/**
 * Query params accepted by `GET /sales` (backend `FindAllSalesSchema`, a
 * strict object: any other param is rejected with 400). Dates are Bogota
 * calendar days (`YYYY-MM-DD`): `startDate` from 00:00, `endDate` up to 23:59.
 * `customerId` and `paymentType` also exist but the list does not use them.
 */
export type SaleListFilters = {
  cashRegisterId?: string;
  status?: SaleStatus;
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
};

/** Filters of `getAllSales`: always a bounded date range. */
export type SaleListRangeFilters = Omit<
  SaleListFilters,
  "page" | "pageSize" | "startDate" | "endDate"
> & {
  startDate: string;
  endDate: string;
};

/** One page of sale headers (`GET /sales`). */
export async function getSales(
  filters: SaleListFilters = {},
): Promise<SalesListOutput> {
  const response = await http.get<ApiResponse<unknown>>("/sales", {
    params: filters,
  });

  return parseSalesListResponse(response.data.data);
}

/**
 * Every sale matching the filters. The backend does not return totals for a
 * filter, so its pages are walked to compute them exactly. A date range is
 * mandatory: without it this would download every sale in the database.
 *
 * Pages are offset-based and ordered newest first: a sale made while paging
 * shifts rows, so the same sale can come back twice. They are deduplicated by
 * `id`.
 */
export async function getAllSales(
  filters: SaleListRangeFilters,
): Promise<SaleSummaryOutput[]> {
  if (!filters.startDate || !filters.endDate) {
    // User-visible through the error state: never an unbounded query.
    throw new Error(MISSING_SALES_DATE_RANGE_MESSAGE);
  }

  const salesById = new Map<string, SaleSummaryOutput>();
  let page = 1;

  while (true) {
    const salesPage = await getSales({
      ...filters,
      page,
      pageSize: SALES_LIST_PAGE_SIZE,
    });
    for (const sale of salesPage.items) {
      salesById.set(sale.id, sale);
    }

    const lastPage = Math.ceil(salesPage.total / salesPage.pageSize);

    if (salesPage.items.length === 0 || page >= lastPage) {
      return [...salesById.values()];
    }

    page += 1;
  }
}

export function getSalesListErrorMessage(
  error: unknown,
  fallback = "No se pudieron cargar las ventas. Inténtalo de nuevo.",
): string {
  return getApiErrorMessage(error, fallback);
}
