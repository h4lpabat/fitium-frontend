import { useQuery } from "@tanstack/react-query";

import { getProducts } from "@/features/products/api/product.api";
import { queryKeys } from "@/shared/api/query-keys";

/** Listado de productos (`["products"]`), sin reintentos automáticos. */
export function useProductsQuery() {
  return useQuery({
    queryKey: queryKeys.products.all,
    queryFn: getProducts,
    retry: false,
  });
}
