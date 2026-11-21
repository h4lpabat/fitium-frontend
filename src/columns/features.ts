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

import type { CashRegisterHistoryRow } from "@/types/cash-register.type";

export type CashRegisterTableMeta = {
  onSelectRegister: (register: CashRegisterHistoryRow) => void;
};

export type CashRegisterColumnMeta = {
  className?: string;
  headerClassName?: string;
};

export const features = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortedRowModel: createSortedRowModel(),
  tableMeta: {} as CashRegisterTableMeta,
  columnMeta: {} as CashRegisterColumnMeta,
});
