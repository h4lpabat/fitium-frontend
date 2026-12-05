import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/shared/api/query-keys";
import { getMembershipPlans } from "@/features/membership-plans/api/membership-plan.api";

/** Listado de planes de membresía (`["plans"]`), sin reintentos automáticos. */
export function usePlansQuery() {
  return useQuery({
    queryKey: queryKeys.plans.all,
    queryFn: getMembershipPlans,
    retry: false,
  });
}
