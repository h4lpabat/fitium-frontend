import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/shared/api/query-keys";

import { getSaleById } from "../api/sale.api";

/** Full sale by id (`["sales", "detail", id]`), without automatic retries. */
export function useSaleDetailQuery(saleId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.sales.detail(saleId ?? ""),
    queryFn: ({ signal }) => getSaleById(saleId as string, signal),
    enabled: Boolean(saleId),
    retry: false,
  });
}
