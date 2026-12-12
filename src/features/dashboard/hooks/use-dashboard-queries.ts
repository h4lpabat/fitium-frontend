import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/shared/api/query-keys";

import {
  getDashboardMemberships,
  getDashboardNewCustomers,
  getDashboardPaymentsByMethod,
  getDashboardRevenue,
  getDashboardSalesByCategory,
  getDashboardStock,
  getDashboardSummary,
  getDashboardTopProducts,
} from "../api/dashboard.api";
import type { DashboardGranularity, DashboardRangeFilters } from "../types/dashboard";

/**
 * One query per widget, so a failing chart never hides the others. While a
 * new period loads, the previous one stays on screen (dimmed, never «empty»).
 * No automatic retries: a contract break or a rejected period will not fix
 * itself, and every card has its own Retry.
 */
const periodQueryOptions = { retry: false, placeholderData: keepPreviousData } as const;

export function useDashboardQueries(
  range: DashboardRangeFilters,
  granularity: DashboardGranularity,
) {
  const summaryQuery = useQuery({
    queryKey: queryKeys.dashboard.summary(range),
    queryFn: () => getDashboardSummary(range),
    ...periodQueryOptions,
  });
  const revenueQuery = useQuery({
    queryKey: queryKeys.dashboard.revenue(range, granularity),
    queryFn: () => getDashboardRevenue(range, granularity),
    ...periodQueryOptions,
  });
  const paymentsByMethodQuery = useQuery({
    queryKey: queryKeys.dashboard.paymentsByMethod(range),
    queryFn: () => getDashboardPaymentsByMethod(range),
    ...periodQueryOptions,
  });
  const topProductsQuery = useQuery({
    queryKey: queryKeys.dashboard.topProducts(range),
    queryFn: () => getDashboardTopProducts(range),
    ...periodQueryOptions,
  });
  const salesByCategoryQuery = useQuery({
    queryKey: queryKeys.dashboard.salesByCategory(range),
    queryFn: () => getDashboardSalesByCategory(range),
    ...periodQueryOptions,
  });
  const newCustomersQuery = useQuery({
    queryKey: queryKeys.dashboard.newCustomers(range, granularity),
    queryFn: () => getDashboardNewCustomers(range, granularity),
    ...periodQueryOptions,
  });
  const membershipsQuery = useQuery({
    queryKey: queryKeys.dashboard.memberships(range),
    queryFn: () => getDashboardMemberships(range),
    ...periodQueryOptions,
  });
  // Snapshot of today's inventory: independent of the period.
  const stockQuery = useQuery({
    queryKey: queryKeys.dashboard.stock(),
    queryFn: () => getDashboardStock(),
    retry: false,
  });

  return {
    summaryQuery,
    revenueQuery,
    paymentsByMethodQuery,
    topProductsQuery,
    salesByCategoryQuery,
    newCustomersQuery,
    membershipsQuery,
    stockQuery,
  };
}

export type DashboardQueries = ReturnType<typeof useDashboardQueries>;

/**
 * Widgets showing an error, or that could not request their data offline
 * (no data yet, or the previous period still on screen).
 */
export function countFailedDashboardQueries(queries: DashboardQueries): number {
  return Object.values(queries).filter(
    (query) =>
      query.isError ||
      (query.fetchStatus === "paused" && (query.isPending || query.isPlaceholderData)),
  ).length;
}
