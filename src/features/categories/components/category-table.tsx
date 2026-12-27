import { useMemo } from "react";

import type {
  Category,
  CategoryTableMeta,
} from "@/features/categories/types/category";
import { useListTable } from "@/shared/hooks/use-list-table";
import { useLostFocusFallback } from "@/shared/hooks/use-lost-focus-fallback";
import { Button } from "@/shared/ui/atoms/button";
import { CountFilterGroup } from "@/shared/ui/molecules/count-filter-group";
import { ListDataTable } from "@/shared/ui/organisms/list-data-table";
import { ListSortToggle } from "@/shared/ui/organisms/list-sort-toggle";
import {
  filterByStatus,
  getStatusFilterOptions,
  type StatusFilter,
} from "@/shared/utils/status-filter";

import { CATEGORY_LIST_HEADING_ID, focusCategoryListHeading } from "./category-list-heading";
import {
  categoryColumns,
  categoryFeatures,
  getCategorySearchText,
} from "./category.columns";

const ALPHABETICAL_ORDER = [{ id: "name", desc: false }];

type CategoryTableProps = {
  categories: Category[];
  statusFilter: StatusFilter;
  onStatusFilterChange: (statusFilter: StatusFilter) => void;
  meta: CategoryTableMeta;
  isBusy: boolean;
};

/** Compact list: figures that filter, search and dense rows. */
function CategoryTable({
  categories,
  statusFilter,
  onStatusFilterChange,
  meta,
  isBusy,
}: CategoryTableProps) {
  const filteredCategories = useMemo(
    () => filterByStatus(categories, statusFilter),
    [categories, statusFilter],
  );
  const list = useListTable({
    features: categoryFeatures,
    columns: categoryColumns,
    data: filteredCategories,
    getRowId: (row) => row.id,
    meta,
    getSearchText: getCategorySearchText,
    filterKey: statusFilter,
    initialSorting: ALPHABETICAL_ORDER,
  });
  const lostFocusHandlers = useLostFocusFallback(focusCategoryListHeading);

  function handleShowAllButtonClick() {
    list.setSearch("");
    onStatusFilterChange("all");
  }

  return (
    <div {...lostFocusHandlers}>
      <ListDataTable
        list={list}
        title="Listado de categorías"
        rowLayout="rows"
        summary={
          <CountFilterGroup
            label="Filtrar por estado"
            options={getStatusFilterOptions(categories, "feminine")}
            value={statusFilter}
            onValueChange={onStatusFilterChange}
          />
        }
        headingProps={{ id: CATEGORY_LIST_HEADING_ID, tabIndex: -1 }}
        caption="Listado de categorías"
        search={{ label: "Buscar categorías", placeholder: "Buscar categorías…" }}
        actions={<ListSortToggle table={list.table} columnId="name" />}
        empty={{
          title: "Sin resultados",
          description: list.hasSearch
            ? "No hay categorías que coincidan con la búsqueda y el estado elegidos."
            : "No hay categorías en este estado.",
          action: (
            <Button variant="outline" onClick={handleShowAllButtonClick}>
              Ver todas las categorías
            </Button>
          ),
        }}
        busy={isBusy}
      />
    </div>
  );
}

export { CategoryTable };
