import type { InventoryMovementTypeFilter } from "@/features/inventory/types/inventory.type";
import { formatDisplayName } from "@/shared/utils/display-text";
import { formatShortDate } from "@/shared/utils/format";

const INVENTORY_TYPE_FILTER_LABELS: Record<InventoryMovementTypeFilter, string> =
  {
    all: "Todos",
    IN: "Entradas",
    SALE: "Ventas",
    ADJUSTMENT: "Ajustes",
    CANCELLATION: "Cancelaciones",
  };

type InventoryMovementFilterSelection = {
  products: Array<{ id: string; name: string }>;
  productFilter: string;
  typeFilter: InventoryMovementTypeFilter;
  startDate?: Date;
  endDate?: Date;
};

/** The active filters in one line: "Agua · Entradas · Desde 01 dic 2026". */
function getInventoryMovementFilterSummary({
  products,
  productFilter,
  typeFilter,
  startDate,
  endDate,
}: InventoryMovementFilterSelection): string {
  const parts: string[] = [];

  if (productFilter !== "all") {
    const product = products.find(({ id }) => id === productFilter);
    parts.push(
      product ? formatDisplayName(product.name) : "Producto seleccionado",
    );
  }
  if (typeFilter !== "all") parts.push(INVENTORY_TYPE_FILTER_LABELS[typeFilter]);
  if (startDate) parts.push(`Desde ${formatShortDate(startDate)}`);
  if (endDate) parts.push(`Hasta ${formatShortDate(endDate)}`);

  return parts.length > 0 ? parts.join(" · ") : "Todos los movimientos";
}

export { getInventoryMovementFilterSummary, INVENTORY_TYPE_FILTER_LABELS };
