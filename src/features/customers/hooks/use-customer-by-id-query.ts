import { useQuery } from "@tanstack/react-query";

import { getCustomerById } from "@/features/customers/api/customer.api";
import { queryKeys } from "@/shared/api/query-keys";

/**
 * Plain customer (`GET /customers/:id`) under `["customers", "by-id", id]`.
 * It must never use `customers.detail`: that key holds the customer page's
 * `CustomerHistory`, a different shape (audit C-1). Disabled without an id.
 */
export function useCustomerByIdQuery(customerId: string | null | undefined) {
  return useQuery({
    queryKey: queryKeys.customers.byId(customerId ?? ""),
    queryFn: () => getCustomerById(customerId as string),
    enabled: Boolean(customerId),
    retry: false,
    staleTime: 60_000,
  });
}
