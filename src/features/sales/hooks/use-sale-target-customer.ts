import { useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";

import { useCustomerByIdQuery, type Customer } from "@/features/customers";
import { queryKeys } from "@/shared/api/query-keys";
import { KEEP_FOCUS_STATE } from "@/shared/utils/navigation-state";

import { SALE_CUSTOMER_PARAM } from "../utils/new-sale-path";

type SaleTargetCustomerStatus = "none" | "loading" | "error" | "inactive" | "ready";

function getStatus(
  customerId: string | null,
  customer: Customer | undefined,
  isError: boolean,
): SaleTargetCustomerStatus {
  if (!customerId) return "none";
  if (customer) return customer.status ? "ready" : "inactive";
  return isError ? "error" : "loading";
}

/**
 * Customer the sale is for (`?cliente=<id>`), the only place that says so: a
 * reload or going back never shows another one. It lives in the address
 * and not in the saved cart: a sale opened from the menu never inherits the
 * customer of an earlier one.
 */
export function useSaleTargetCustomer() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const customerId = searchParams.get(SALE_CUSTOMER_PARAM) || null;
  const customerQuery = useCustomerByIdQuery(customerId);

  function removeCustomer() {
    setSearchParams(
      (currentParams) => {
        currentParams.delete(SALE_CUSTOMER_PARAM);
        return currentParams;
      },
      { replace: true },
    );
  }

  /** Change made inside a screen: the focus stays where the person is. */
  function selectCustomer(nextCustomer: Customer | null) {
    if (nextCustomer) {
      // Already known: no loading state while the address changes.
      queryClient.setQueryData(queryKeys.customers.byId(nextCustomer.id), nextCustomer);
    }

    setSearchParams(
      (currentParams) => {
        if (nextCustomer) currentParams.set(SALE_CUSTOMER_PARAM, nextCustomer.id);
        else currentParams.delete(SALE_CUSTOMER_PARAM);
        return currentParams;
      },
      { replace: true, state: KEEP_FOCUS_STATE },
    );
  }

  return {
    customerId,
    customer: customerQuery.data ?? null,
    status: getStatus(customerId, customerQuery.data, customerQuery.isError),
    isRetrying: customerQuery.isFetching,
    retry: () => customerQuery.refetch(),
    selectCustomer,
    removeCustomer,
  };
}

export type SaleTargetCustomer = ReturnType<typeof useSaleTargetCustomer>;
