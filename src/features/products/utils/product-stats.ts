import type { ProductWithCategoryRow } from "@/features/products/types/product.type";

import { LOW_STOCK_THRESHOLD } from "./product";

/** Category filter value that shows every product. */
export const ALL_CATEGORIES_FILTER = "all";

/** `low-stock` only has active products: inactive ones are not sold. */
export type ProductAvailabilityFilter = "all" | "low-stock" | "inactive";

/** Price by stock of the active products (inactive ones are not sold). */
export function getInventoryValue(rows: readonly ProductWithCategoryRow[]) {
  return rows
    .filter((row) => row.isActive)
    .reduce((total, row) => total + row.price * row.stock, 0);
}

export function filterProductsByAvailability(
  rows: ProductWithCategoryRow[],
  availabilityFilter: ProductAvailabilityFilter,
): ProductWithCategoryRow[] {
  switch (availabilityFilter) {
    case "low-stock":
      return rows.filter(
        (row) => row.isActive && row.stock <= LOW_STOCK_THRESHOLD,
      );
    case "inactive":
      return rows.filter((row) => !row.isActive);
    default:
      return rows;
  }
}

/** The figures of the list, which are also its availability filter. */
export function getProductAvailabilityOptions(rows: ProductWithCategoryRow[]) {
  const countRows = (availabilityFilter: ProductAvailabilityFilter) =>
    filterProductsByAvailability(rows, availabilityFilter).length;

  return [
    { value: "all", label: "Todos", count: rows.length },
    { value: "low-stock", label: "Stock bajo", count: countRows("low-stock") },
    { value: "inactive", label: "Inactivos", count: countRows("inactive") },
  ] as const;
}

/** Rows of the selected category, or every row with `ALL_CATEGORIES_FILTER`. */
export function filterProductsByCategory(
  rows: ProductWithCategoryRow[],
  categoryFilter: string,
) {
  return categoryFilter === ALL_CATEGORIES_FILTER
    ? rows
    : rows.filter((row) => row.category.id === categoryFilter);
}
