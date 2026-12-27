import { useMemo, type ReactNode } from "react";

import { INVENTORY_MOVEMENTS_TITLE_ID } from "@/features/inventory/components/inventory-movement-heading-ids";
import {
  inventoryMovementColumns,
  inventoryMovementFeatures,
} from "@/features/inventory/components/inventory-movement.columns";
import type {
  InventoryMovementRow,
  InventoryMovementTypeFilter,
} from "@/features/inventory/types/inventory.type";
import {
  filterMovementsByType,
  getMovementTypeOptions,
} from "@/features/inventory/utils/inventory-movement-list";
import { useListTable } from "@/shared/hooks/use-list-table";
import { Button } from "@/shared/ui/atoms/button";
import { CountFilterGroup } from "@/shared/ui/molecules/count-filter-group";
import { ListDataTable } from "@/shared/ui/organisms/list-data-table";
import { ListSortToggle } from "@/shared/ui/organisms/list-sort-toggle";

const NEWEST_FIRST = [{ id: "createdAt", desc: true }];
const DATE_ORDER_LABELS = { ascending: "Antiguos", descending: "Recientes" };

type InventoryMovementsTableProps = {
  /** Movements of every type for the product and dates asked to the server. */
  rows: InventoryMovementRow[];
  typeFilter: InventoryMovementTypeFilter;
  onTypeFilterChange: (typeFilter: InventoryMovementTypeFilter) => void;
  filterSignature: string;
  hasFilters: boolean;
  onClearFilters: () => void;
  isRefreshing: boolean;
  /** Product and date filters; receives the order button for phones. */
  renderFilters: (sortToggle: ReactNode) => ReactNode;
};

/** Compact list of movements: figures by type that filter, filters and dense rows. */
function InventoryMovementsTable({
  rows,
  typeFilter,
  onTypeFilterChange,
  filterSignature,
  hasFilters,
  onClearFilters,
  isRefreshing,
  renderFilters,
}: InventoryMovementsTableProps) {
  const filteredRows = useMemo(
    () => filterMovementsByType(rows, typeFilter),
    [rows, typeFilter],
  );
  const list = useListTable({
    features: inventoryMovementFeatures,
    columns: inventoryMovementColumns,
    data: filteredRows,
    getRowId: (row) => row.id,
    initialSorting: NEWEST_FIRST,
    filterKey: `${filterSignature}|${typeFilter}`,
  });

  return (
    <ListDataTable
      list={list}
      title="Movimientos registrados"
      rowLayout="rows"
      summary={
        <CountFilterGroup
          label="Filtrar por tipo"
          options={getMovementTypeOptions(rows)}
          value={typeFilter}
          onValueChange={onTypeFilterChange}
        />
      }
      headingProps={{ id: INVENTORY_MOVEMENTS_TITLE_ID, tabIndex: -1 }}
      caption="Movimientos registrados"
      actions={renderFilters(
        <ListSortToggle
          table={list.table}
          columnId="createdAt"
          labels={DATE_ORDER_LABELS}
        />,
      )}
      busy={isRefreshing}
      empty={{
        title: hasFilters
          ? "Sin movimientos con estos filtros"
          : "Sin movimientos",
        description: hasFilters
          ? "No hay movimientos que coincidan con los filtros seleccionados."
          : "No hay movimientos para mostrar.",
        action: hasFilters ? (
          <Button variant="outline" onClick={onClearFilters}>
            Ver todos los movimientos
          </Button>
        ) : undefined,
      }}
    />
  );
}

export { InventoryMovementsTable };
