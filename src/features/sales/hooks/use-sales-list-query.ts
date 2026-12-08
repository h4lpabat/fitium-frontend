import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/shared/api/query-keys";

import { getAllSales, type SaleListRangeFilters } from "../api/sale.api";

/**
 * Sales matching the filters of the daily list (always a bounded day). The
 * previous list stays on screen while new filters load, and it does not retry
 * by itself: the error state offers «Reintentar».
 */
export function useSalesListQuery(filters: SaleListRangeFilters) {
  return useQuery({
    queryKey: queryKeys.sales.list(filters),
    queryFn: () => getAllSales(filters),
    retry: false,
    placeholderData: keepPreviousData,
  });
}
