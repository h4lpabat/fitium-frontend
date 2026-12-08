import { useQuery } from "@tanstack/react-query";

import type { Customer } from "@/features/customers/types/customer";
import { getCustomers } from "@/features/customers/api/customer.api";
import type { MembershipPlan } from "@/features/membership-plans/types/membership-plan";
import { getMembershipPlans } from "@/features/membership-plans/api/membership-plan.api";
import { queryKeys } from "@/shared/api/query-keys";

import { getAllMemberships } from "../api/membership.api";
import type { Membership } from "../types/membership";

export type MembershipDirectory = {
  memberships: Membership[];
  customers: Customer[];
  plans: MembershipPlan[];
};

/**
 * Datos necesarios para las pantallas de membresías: membresías, clientes y
 * planes en una sola consulta. La API solo devuelve IDs, así que los nombres se
 * resuelven aquí.
 */
export function useMembershipDirectoryQuery() {
  return useQuery({
    queryKey: queryKeys.memberships.directory(),
    queryFn: async (): Promise<MembershipDirectory> => {
      const [memberships, customers, plans] = await Promise.all([
        getAllMemberships(),
        getCustomers(),
        getMembershipPlans(),
      ]);

      return { memberships, customers, plans };
    },
    retry: false,
  });
}
