import { useQuery } from "@tanstack/react-query";

import { getProducts } from "@/api/product.api";
import { queryKeys } from "@/api/query-keys";

/** Listado de productos (`["products"]`), sin reintentos automáticos. */
export function useProductsQuery() {
  return useQuery({
    queryKey: queryKeys.products.all,
    queryFn: getProducts,
    retry: false,
  });
}
