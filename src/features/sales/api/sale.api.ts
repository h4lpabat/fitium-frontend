import axios from "axios";

import { getApiErrorMessage, http, type ApiResponse } from "@/shared/api/http";

import type { SalePaymentType, SaleStatus } from "../types/sale";
import {
  parseSaleDetailResponse,
  parseSalesListResponse,
  type SaleDetailOutput,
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
 * `customerId` and `paymentType` narrow the check of an uncertain new sale.
 */
export type SaleListFilters = {
  cashRegisterId?: string;
  customerId?: string;
  paymentType?: SalePaymentType;
  status?: SaleStatus;
  saleNumber?: number;
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
};

/** Filters of `getAllSales`: always a bounded date range. */
export type SaleListRangeFilters = Omit<
  SaleListFilters,
  "page" | "pageSize" | "startDate" | "endDate" | "saleNumber"
> & {
  startDate: string;
  endDate: string;
};

/** One page of sale headers (`GET /sales`). */
export async function getSales(
  filters: SaleListFilters = {},
  signal?: AbortSignal,
): Promise<SalesListOutput> {
  const response = await http.get<ApiResponse<unknown>>("/sales", {
    params: filters,
    signal,
  });

  return parseSalesListResponse(response.data.data);
}

/** Sale of any day with this consecutive number, or `null`. */
export async function findSaleByNumber(
  saleNumber: number,
): Promise<SaleSummaryOutput | null> {
  const salesPage = await getSales({ saleNumber, page: 1, pageSize: 1 });

  return salesPage.items[0] ?? null;
}

export type SalePagesWalk = {
  sales: SaleSummaryOutput[];
  /** `false` if the filtered set changed while its pages were walked. */
  isConsistent: boolean;
};

/** Walks every page of the filters once, deduplicating by `id`. */
async function walkSalePages(
  filters: SaleListRangeFilters,
  signal?: AbortSignal,
): Promise<SalePagesWalk> {
  const salesById = new Map<string, SaleSummaryOutput>();
  const reportedTotals = new Set<number>();
  let page = 1;

  while (true) {
    // A cancelled query (e.g. the user changed day) stops the walk.
    signal?.throwIfAborted();
    const salesPage = await getSales(
      { ...filters, page, pageSize: SALES_LIST_PAGE_SIZE },
      signal,
    );
    reportedTotals.add(salesPage.total);
    for (const sale of salesPage.items) {
      salesById.set(sale.id, sale);
    }

    const lastPage = Math.ceil(salesPage.total / salesPage.pageSize);

    if (salesPage.items.length === 0 || page >= lastPage) {
      return {
        sales: [...salesById.values()],
        isConsistent:
          reportedTotals.size === 1 && salesById.size === salesPage.total,
      };
    }

    page += 1;
  }
}

/**
 * Every sale matching the filters. The backend does not return totals for a
 * filter, so its pages are walked to compute them exactly. A date range is
 * mandatory: without it this would download every sale in the database.
 *
 * Pages are offset-based and ordered newest first. A sale made while paging
 * shifts rows down (the same sale comes back twice: deduplicated by `id`); a
 * sale leaving the filter mid-walk (e.g. a pending sale gets paid) shifts
 * rows up and one sale is skipped. When the total changes between pages or
 * the gathered count does not match it, the walk is repeated once (bounded:
 * at most two walks) and the second result is used.
 */
export async function getAllSales(
  filters: SaleListRangeFilters,
  signal?: AbortSignal,
): Promise<SaleSummaryOutput[]> {
  const walk = await getAllSalesWithConsistency(filters, signal);

  return walk.sales;
}

/**
 * Same as `getAllSales`, also telling whether the last walk was consistent:
 * `false` means the set kept changing on both walks and a sale may be
 * missing, so the caller can offer a reload.
 */
export async function getAllSalesWithConsistency(
  filters: SaleListRangeFilters,
  signal?: AbortSignal,
): Promise<SalePagesWalk> {
  if (!filters.startDate || !filters.endDate) {
    // User-visible through the error state: never an unbounded query.
    throw new Error(MISSING_SALES_DATE_RANGE_MESSAGE);
  }

  const firstWalk = await walkSalePages(filters, signal);

  if (firstWalk.isConsistent) {
    return firstWalk;
  }

  return walkSalePages(filters, signal);
}

/**
 * Full sale: header, lines, payments and the memberships it created
 * (`GET /sales/:id`). The payments come in the same response, read in the
 * same transaction, so no second request is needed.
 */
export async function getSaleById(
  id: string,
  signal?: AbortSignal,
): Promise<SaleDetailOutput> {
  const response = await http.get<ApiResponse<unknown>>(
    `/sales/${encodeURIComponent(id)}`,
    { signal },
  );

  return parseSaleDetailResponse(response.data.data);
}

/**
 * `true` when the sale cannot exist: the backend answers 404 for an unknown
 * sale and 400 for an id that is not a UUID (the only input of the request).
 */
export function isSaleNotFoundError(error: unknown): boolean {
  if (!axios.isAxiosError(error)) {
    return false;
  }

  const status = error.response?.status;

  return status === 404 || status === 400;
}

export function getSaleDetailErrorMessage(
  error: unknown,
  fallback = "No se pudo cargar la venta. Inténtalo de nuevo.",
): string {
  return getApiErrorMessage(error, fallback);
}

export function getSaleSearchErrorMessage(
  error: unknown,
  fallback = "No se pudo buscar la venta. Inténtalo de nuevo.",
): string {
  return getApiErrorMessage(error, fallback);
}

export function getSalesListErrorMessage(
  error: unknown,
  fallback = "No se pudieron cargar las ventas. Inténtalo de nuevo.",
): string {
  return getApiErrorMessage(error, fallback);
}
