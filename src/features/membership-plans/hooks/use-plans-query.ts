import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/api/query-keys";
// TODO(migration): import from "../api/membership-plan.api" once
// `src/hooks/queries/queries.test.tsx` mocks the feature path; the shim path
// keeps that (out-of-scope) test's `vi.mock("@/api/membership-plan.api")` effective.
import { getMembershipPlans } from "@/api/membership-plan.api";

/** Listado de planes de membresía (`["plans"]`), sin reintentos automáticos. */
export function usePlansQuery() {
  return useQuery({
    queryKey: queryKeys.plans.all,
    queryFn: getMembershipPlans,
    retry: false,
  });
}
