import type { ProductWithCategoryRow } from "@/features/products/types/product.type";

import { LOW_STOCK_THRESHOLD } from "./product";

/** Category filter value that shows every product. */
export const ALL_CATEGORIES_FILTER = "all";

export type ProductStats = {
  productCount: number;
  categoryCount: number;
  inventoryValue: number;
  lowStockCount: number;
};

/**
 * Catalog metrics. Value and low stock only count active products (inactive
 * ones are not sold); product and category counts include every product.
 */
export function getProductStats(rows: ProductWithCategoryRow[]): ProductStats {
  const activeRows = rows.filter((row) => row.isActive);

  return {
    productCount: rows.length,
    categoryCount: new Set(rows.map((row) => row.category.id)).size,
    inventoryValue: activeRows.reduce(
      (total, row) => total + row.price * row.stock,
      0,
    ),
    lowStockCount: activeRows.filter((row) => row.stock <= LOW_STOCK_THRESHOLD)
      .length,
  };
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
