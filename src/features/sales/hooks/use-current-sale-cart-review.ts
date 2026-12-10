import { useMemo } from "react";

import { usePlansQuery } from "@/features/membership-plans";
import { useProductsQuery } from "@/features/products";

import type { SaleCartLine } from "../types/sale-cart";
import { reviewSaleCartAgainstCatalog, type SaleCartReview } from "../utils/sale-cart-review";

export type CurrentSaleCartReview =
  | { status: "checking" }
  | { status: "error"; error: unknown; retry: () => Promise<unknown>; isRetrying: boolean }
  | { status: "ready"; review: SaleCartReview };

/**
 * The cart compared with the products and plans read from the server AFTER
 * this screen opened: a cached catalog from the new sale screen, or prices
 * kept in the draft, never decide the total charged. `isFetchedAfterMount`
 * alone is not enough (it is also `true` after a failed read, which would let
 * cached data through): the last read must also have succeeded. A failed
 * background refresh blocks charging too, until a retry succeeds.
 */
export function useCurrentSaleCartReview(
  lines: readonly SaleCartLine[],
): CurrentSaleCartReview {
  const productsQuery = useProductsQuery();
  const plansQuery = usePlansQuery();
  const isFresh =
    productsQuery.isFetchedAfterMount &&
    productsQuery.isSuccess &&
    plansQuery.isFetchedAfterMount &&
    plansQuery.isSuccess;
  const products = productsQuery.data;
  const plans = plansQuery.data;

  const review = useMemo(
    () =>
      products && plans ? reviewSaleCartAgainstCatalog(lines, products, plans) : null,
    [lines, products, plans],
  );

  if (productsQuery.isError || plansQuery.isError) {
    return {
      status: "error",
      error: productsQuery.error ?? plansQuery.error,
      retry: () => Promise.all([productsQuery.refetch(), plansQuery.refetch()]),
      isRetrying: productsQuery.isFetching || plansQuery.isFetching,
    };
  }

  if (!isFresh || !review) {
    return { status: "checking" };
  }

  return { status: "ready", review };
}
