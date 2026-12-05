import { useQuery } from "@tanstack/react-query";

// TODO(migration): import from "@/features/products/api/product.api" once
// queries.test.tsx and inventory-movements tests mock that path instead of the
// "@/api/product.api" shim.
import { getProducts } from "@/api/product.api";
import { queryKeys } from "@/shared/api/query-keys";

/** Listado de productos (`["products"]`), sin reintentos automáticos. */
export function useProductsQuery() {
  return useQuery({
    queryKey: queryKeys.products.all,
    queryFn: getProducts,
    retry: false,
  });
}
