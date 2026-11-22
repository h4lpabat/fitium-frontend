import { useQuery } from "@tanstack/react-query";

import { getMembershipPlans } from "@/api/membership-plan.api";
import { queryKeys } from "@/api/query-keys";

/** Listado de planes de membresía (`["plans"]`), sin reintentos automáticos. */
export function usePlansQuery() {
  return useQuery({
    queryKey: queryKeys.plans.all,
    queryFn: getMembershipPlans,
    retry: false,
  });
}
