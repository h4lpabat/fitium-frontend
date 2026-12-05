import { useQuery } from "@tanstack/react-query";

import { getCategories } from "@/features/categories/api/category.api";
import { queryKeys } from "@/shared/api/query-keys";

/** Listado de categorías (`["categories"]`), sin reintentos automáticos. */
export function useCategoriesQuery() {
  return useQuery({
    queryKey: queryKeys.categories.all,
    queryFn: getCategories,
    retry: false,
  });
}
