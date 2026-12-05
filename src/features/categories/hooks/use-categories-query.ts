import { useQuery } from "@tanstack/react-query";

// TODO(migration): import from "@/features/categories/api/category.api" once
// products/queries tests mock that path instead of the "@/api/category.api" shim.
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
