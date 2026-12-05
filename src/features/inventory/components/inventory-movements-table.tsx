import { RotateCcw } from "lucide-react";

import {
  inventoryMovementColumns,
  inventoryMovementFeatures,
} from "@/features/inventory/components/inventory-movement.columns";
import { INVENTORY_MOVEMENTS_TITLE_ID } from "@/features/inventory/components/inventory-movement-heading-ids";
import type { InventoryMovementRow } from "@/features/inventory/types/inventory.type";
import { useListTable } from "@/shared/hooks/use-list-table";
import { Button } from "@/shared/ui/atoms/button";
import { ListDataTable } from "@/shared/ui/organisms/list-data-table";

function InventoryMovementsTable({
  rows,
  isRefreshing,
  filterSignature,
  hasFilters,
  onClearFilters,
}: {
  rows: InventoryMovementRow[];
  isRefreshing: boolean;
  filterSignature: string;
  hasFilters: boolean;
  onClearFilters: () => void;
}) {
  const list = useListTable({
    features: inventoryMovementFeatures,
    columns: inventoryMovementColumns,
    data: rows,
    getRowId: (row) => row.id,
    initialSorting: [{ id: "createdAt", desc: true }],
    filterKey: filterSignature,
  });

  return (
    <ListDataTable
      list={list}
      title="Movimientos registrados"
      description="Consulta el efecto de cada movimiento sobre el stock."
      headingProps={{ id: INVENTORY_MOVEMENTS_TITLE_ID, tabIndex: -1 }}
      busy={isRefreshing}
      empty={{
        title: hasFilters
          ? "Sin movimientos con estos filtros"
          : "Sin movimientos",
        description: hasFilters
          ? "No hay movimientos que coincidan con los filtros seleccionados."
          : "No hay movimientos para mostrar.",
        action: hasFilters ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClearFilters}
          >
            <RotateCcw aria-hidden="true" />
            Limpiar filtros
          </Button>
        ) : undefined,
      }}
    />
  );
}

export { InventoryMovementsTable };
