import { useQuery } from "@tanstack/react-query";

import { getCustomers } from "@/features/customers/api/customer.api";
import { queryKeys } from "@/shared/api/query-keys";

/** Listado de clientes (`["customers"]`), sin reintentos automáticos. */
export function useCustomersQuery() {
  return useQuery({
    queryKey: queryKeys.customers.all,
    queryFn: getCustomers,
    retry: false,
  });
}
