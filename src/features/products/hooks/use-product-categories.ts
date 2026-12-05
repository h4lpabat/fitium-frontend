import { useMemo } from "react";

import type { CategoriesStatus } from "@/features/products/types/product-form";
// TODO(migration): import from "@/features/categories" public exports once the
// products tests mock the feature path instead of the "@/api/category.api" shim.
import { useCategoriesQuery } from "@/hooks/queries/use-categories-query";

/**
 * Categories offered by the product forms and the category filter. If a
 * background reload fails but there are cached categories, those keep being
 * used: the error only shows when there is nothing to choose from.
 */
export function useProductCategories() {
  const {
    data: categoryList,
    isPending: isCategoriesPending,
    isError: isCategoriesError,
    isFetching: isCategoriesFetching,
    refetch: refetchCategories,
  } = useCategoriesQuery();

  const categories = useMemo(() => categoryList ?? [], [categoryList]);
  const activeCategories = useMemo(
    () => categories.filter((category) => category.status),
    [categories],
  );
  const categoriesStatus = useMemo<CategoriesStatus>(
    () => ({
      isLoading: isCategoriesPending && !isCategoriesError,
      isError: isCategoriesError && categoryList === undefined,
      isRetrying: isCategoriesFetching,
      onRetry: () => refetchCategories(),
    }),
    [
      isCategoriesPending,
      isCategoriesError,
      categoryList,
      isCategoriesFetching,
      refetchCategories,
    ],
  );

  return { categories, activeCategories, categoriesStatus };
}
