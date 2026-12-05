import { useMemo } from "react";

import { useProductsQuery } from "@/features/products";

/**
 * Products for the movement filter, sorted by name (Spanish collation), plus
 * an id index used to show each movement's product name.
 */
export function useInventoryProductOptions() {
  const productsQuery = useProductsQuery();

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
