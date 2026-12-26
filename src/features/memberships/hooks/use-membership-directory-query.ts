import { keepPreviousData, useQuery } from "@tanstack/react-query";

import type { Customer } from "@/features/customers/types/customer";
import { getCustomers } from "@/features/customers/api/customer.api";
import type { MembershipPlan } from "@/features/membership-plans/types/membership-plan";
import { getMembershipPlans } from "@/features/membership-plans/api/membership-plan.api";
import { queryKeys } from "@/shared/api/query-keys";

import { getAllMemberships } from "../api/membership.api";
import type {
  Membership,
  MembershipDirectoryFilters,
} from "../types/membership";

/**
 * Memberships change only when a sale is made, so a minute of freshness
 * avoids re-reading every page (and the backend's expire UPDATE per page) on
 * each visit or window focus.
 */
export const MEMBERSHIP_DIRECTORY_STALE_TIME_MILLISECONDS = 60_000;

export type MembershipDirectory = {
  memberships: Membership[];
  customers: Customer[];
  plans: MembershipPlan[];
};

function toRequestFilters({
  status,
  activeOn,
  endDateFrom,
}: MembershipDirectoryFilters): MembershipDirectoryFilters {
  // The backend uses a strict schema: never send `undefined` keys, and keep
  // the cache key free of them too.
  return {
    ...(status === undefined ? {} : { status }),
    ...(activeOn === undefined ? {} : { activeOn }),
    ...(endDateFrom === undefined ? {} : { endDateFrom }),
  };
}

/**
 * Data the membership pages need: memberships, customers and plans in one
 * query. The API only returns IDs, so names are resolved from the catalogs.
 */
export function useMembershipDirectoryQuery(
  filters: MembershipDirectoryFilters,
) {
  const requestFilters = toRequestFilters(filters);

  return useQuery({
    queryKey: queryKeys.memberships.directory(requestFilters),
    queryFn: async (): Promise<MembershipDirectory> => {
      const [memberships, customers, plans] = await Promise.all([
        getAllMemberships(requestFilters),
        getCustomers(),
        getMembershipPlans(),
      ]);

      return { memberships, customers, plans };
    },
    staleTime: MEMBERSHIP_DIRECTORY_STALE_TIME_MILLISECONDS,
    // Changing the queried day switches the server filter: keep the filters
    // and table on screen while it loads.
    placeholderData: keepPreviousData,
    retry: false,
  });
}
