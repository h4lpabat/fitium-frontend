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

import type { MembershipPlan } from "@/api/membership-plan.api";

export type PlanTableMeta = {
  onEditPlan: (plan: MembershipPlan, trigger?: HTMLElement | null) => void;
  onChangePlanStatus: (
    plan: MembershipPlan,
    trigger?: HTMLElement | null,
  ) => void;
  /** Deshabilita cambiar estado mientras la lista se recarga (datos posiblemente viejos). */
  isStatusChangeDisabled?: boolean;
};

export type PlanColumnMeta = {
  className?: string;
  headerClassName?: string;
};

export const planFeatures = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortedRowModel: createSortedRowModel(),
  tableMeta: {} as PlanTableMeta,
  columnMeta: {} as PlanColumnMeta,
});
