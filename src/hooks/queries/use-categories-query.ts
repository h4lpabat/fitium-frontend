import { useQuery } from "@tanstack/react-query";

import { getCategories } from "@/api/category.api";
import { queryKeys } from "@/api/query-keys";

/** Listado de categorías (`["categories"]`), sin reintentos automáticos. */
export function useCategoriesQuery() {
  return useQuery({
    queryKey: queryKeys.categories.all,
    queryFn: getCategories,
    retry: false,
  });
}
