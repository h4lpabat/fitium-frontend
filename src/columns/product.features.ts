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

import type { ProductWithCategoryRow } from "@/types/product.type";

export type ProductTableMeta = {
  onSelectProduct: (
    product: ProductWithCategoryRow,
    trigger?: HTMLElement | null,
  ) => void;
  onEditProduct: (
    product: ProductWithCategoryRow,
    trigger?: HTMLElement | null,
  ) => void;
  onEntryProduct: (
    product: ProductWithCategoryRow,
    trigger?: HTMLElement | null,
  ) => void;
  onAdjustmentProduct: (
    product: ProductWithCategoryRow,
    trigger?: HTMLElement | null,
  ) => void;
  onChangeProductStatus: (
    product: ProductWithCategoryRow,
    trigger?: HTMLElement | null,
  ) => void;
};

export type ProductColumnMeta = {
  className?: string;
  headerClassName?: string;
};

export const productFeatures = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortedRowModel: createSortedRowModel(),
  tableMeta: {} as ProductTableMeta,
  columnMeta: {} as ProductColumnMeta,
});
