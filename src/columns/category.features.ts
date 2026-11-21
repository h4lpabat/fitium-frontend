import {
  columnFilteringFeature,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
} from "@tanstack/react-table";

import type { Category } from "@/api/category.api";

export type CategoryTableMeta = {
  onEditCategory: (category: Category, trigger?: HTMLElement | null) => void;
  onChangeCategoryStatus: (
    category: Category,
    trigger?: HTMLElement | null,
  ) => void;
  /** Deshabilita cambiar estado mientras la lista se recarga (datos posiblemente viejos). */
  isStatusChangeDisabled?: boolean;
};

export type CategoryColumnMeta = {
  className?: string;
  headerClassName?: string;
};

export const categoryFeatures = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortedRowModel: createSortedRowModel(),
  tableMeta: {} as CategoryTableMeta,
  columnMeta: {} as CategoryColumnMeta,
});
