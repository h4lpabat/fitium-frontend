import { useQuery } from "@tanstack/react-query";

import { getCustomerHistory } from "@/features/customers/api/customer.api";
import { queryKeys } from "@/shared/api/query-keys";

/** Historial del cliente (`["customers", "detail", id]`), sin reintentos. */
export function useCustomerHistoryQuery(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.customers.detail(id ?? ""),
    queryFn: () => getCustomerHistory(id as string),
    enabled: Boolean(id),
    retry: false,
  });
}
