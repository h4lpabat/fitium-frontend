import { http, type ApiResponse } from "@/shared/api/http";

import type { DashboardGranularity, DashboardRangeFilters } from "../types/dashboard";
import {
  parseDashboardSummaryResponse,
  parseMembershipsOverviewResponse,
  parseNewCustomersSeriesResponse,
  parsePaymentsByMethodResponse,
  parseRevenueSeriesResponse,
  parseSalesByCategoryResponse,
  parseStockOverviewResponse,
  parseTopProductsResponse,
} from "./dashboard-response";

/** Rows shown by the ranking cards. */
const TOP_PRODUCTS_LIMIT = 5;
const LOW_STOCK_LIMIT = 6;

/** The backend validates with a strict object: never send unknown params. */
type DashboardRequestParams =
  | DashboardRangeFilters
  | (DashboardRangeFilters & { granularity: DashboardGranularity })
  | (DashboardRangeFilters & { limit: number })
  | { limit: number };

async function getDashboardResource<TResource>(
  path: string,
  params: DashboardRequestParams,
  parse: (payload: unknown) => TResource,
): Promise<TResource> {
  const response = await http.get<ApiResponse<unknown>>(path, { params });

  return parse(response.data.data);
}

/** Period KPIs and their change against the previous period. */
export function getDashboardSummary(range: DashboardRangeFilters) {
  return getDashboardResource("/dashboard/summary", range, parseDashboardSummaryResponse);
}

/** Money received vs. invoiced along the period. */
export function getDashboardRevenue(
  range: DashboardRangeFilters,
  granularity: DashboardGranularity,
) {
  return getDashboardResource(
    "/dashboard/revenue",
    { ...range, granularity },
    parseRevenueSeriesResponse,
  );
}

/** Payments received split by method (always CASH, CARD and TRANSFER). */
export function getDashboardPaymentsByMethod(range: DashboardRangeFilters) {
  return getDashboardResource(
    "/dashboard/payments-by-method",
    range,
    parsePaymentsByMethodResponse,
  );
}

/** Best-selling products by units. */
export function getDashboardTopProducts(range: DashboardRangeFilters) {
  return getDashboardResource(
    "/dashboard/top-products",
    { ...range, limit: TOP_PRODUCTS_LIMIT },
    parseTopProductsResponse,
  );
}

/** Product sales grouped by category. */
export function getDashboardSalesByCategory(range: DashboardRangeFilters) {
  return getDashboardResource(
    "/dashboard/sales-by-category",
    range,
    parseSalesByCategoryResponse,
  );
}

/** New customers along the period. */
export function getDashboardNewCustomers(
  range: DashboardRangeFilters,
  granularity: DashboardGranularity,
) {
  return getDashboardResource(
    "/dashboard/new-customers",
    { ...range, granularity },
    parseNewCustomersSeriesResponse,
  );
}

/** Current inventory snapshot: the endpoint takes no dates. */
export function getDashboardStock() {
  return getDashboardResource(
    "/dashboard/stock",
    { limit: LOW_STOCK_LIMIT },
    parseStockOverviewResponse,
  );
}

/** Customers with access today, expiring soon and plan sales of the period. */
export function getDashboardMemberships(range: DashboardRangeFilters) {
  return getDashboardResource(
    "/dashboard/memberships",
    range,
    parseMembershipsOverviewResponse,
  );
}
