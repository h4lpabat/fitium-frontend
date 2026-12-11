import { useMemo, useState } from "react";

import { usePlansQuery } from "@/features/membership-plans";
import { useProductsQuery } from "@/features/products";

import type { SaleCartLine } from "../types/sale-cart";
import { reviewSaleCartAgainstCatalog, type SaleCartReview } from "../utils/sale-cart-review";

export type CatalogReadFailure = {
  error: unknown;
  retry: () => Promise<unknown>;
  isRetrying: boolean;
};

export type CurrentSaleCartReview =
  | { status: "checking" }
  | ({ status: "error" } & CatalogReadFailure)
  | {
      status: "ready";
      review: SaleCartReview;
      /** A later refresh failed: charging is blocked until a retry works. */
      refreshFailure: CatalogReadFailure | null;
    };

/**
 * The cart compared with the products and plans read from the server AFTER
 * this screen opened: a cached catalog from the new sale screen, or prices
 * kept in the draft, never decide the total charged. `isFetchedAfterMount`
 * alone is not enough (it is also `true` after a failed read, which would let
 * cached data through): the last read must also have succeeded. A failed
 * background refresh, after a fresh read, keeps the form (and what the
 * cashier filled in) but blocks charging until a retry succeeds.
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
  const [hasReadFreshCatalog, setHasReadFreshCatalog] = useState(false);
  if (isFresh && !hasReadFreshCatalog) {
    setHasReadFreshCatalog(true);
  }
  const products = productsQuery.data;
  const plans = plansQuery.data;

  const review = useMemo(
    () =>
      products && plans ? reviewSaleCartAgainstCatalog(lines, products, plans) : null,
    [lines, products, plans],
  );

  const readFailure: CatalogReadFailure | null =
    productsQuery.isError || plansQuery.isError
      ? {
          error: productsQuery.error ?? plansQuery.error,
          retry: () => Promise.all([productsQuery.refetch(), plansQuery.refetch()]),
          isRetrying: productsQuery.isFetching || plansQuery.isFetching,
        }
      : null;

  if (hasReadFreshCatalog && review) {
    return { status: "ready", review, refreshFailure: readFailure };
  }

  if (readFailure) {
    return { status: "error", ...readFailure };
  }

  if (!isFresh || !review) {
    return { status: "checking" };
  }

  return { status: "ready", review, refreshFailure: null };
}
