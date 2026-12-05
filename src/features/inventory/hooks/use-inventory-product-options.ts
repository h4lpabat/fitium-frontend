import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

// TODO(migration): import from the products feature public API
// (`@/features/products/index.ts`) once it exists and the inventory tests mock
// that path instead of the "@/api/product.api" shim.
import { getProducts } from "@/api/product.api";
import { queryKeys } from "@/shared/api/query-keys";

/**
 * Products for the movement filter, sorted by name (Spanish collation), plus
 * an id index used to show each movement's product name.
 */
export function useInventoryProductOptions() {
  const productsQuery = useQuery({
    queryKey: queryKeys.products.all,
    queryFn: getProducts,
    retry: false,
  });

  const products = useMemo(
    () =>
      [...(productsQuery.data ?? [])].sort((first, second) =>
        first.name.localeCompare(second.name, "es"),
      ),
    [productsQuery.data],
  );

  const productsById = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products],
  );

  return {
    products,
    productsById,
    isLoadingProducts: productsQuery.isPending,
  };
}
