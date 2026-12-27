import type { ColumnDef } from "@tanstack/react-table";

import {
  InventoryMovementQuantity,
  InventoryMovementTypeBadge,
} from "@/features/inventory/components/inventory-movement-values";
import type { InventoryMovementRow } from "@/features/inventory/types/inventory.type";
import {
  getInventoryMovementTypeLabel,
  parseInventoryMovementDate,
} from "@/features/inventory/utils/inventory";
import { formatDisplayName } from "@/shared/utils/display-text";
import { DenseNameCell } from "@/shared/ui/molecules/dense-name-cell";
import { formatShortDate, formatTime } from "@/shared/utils/format";
import {
  createListFeatures,
  type ListFeatures,
} from "@/shared/utils/table/list-features";

/** Features de la tabla de movimientos (una sola vez, a nivel de módulo). */
const inventoryMovementFeatures = createListFeatures();

const productCollator = new Intl.Collator("es", { sensitivity: "base" });

/** Second line of a phone row: "Venta · 13 mar 2026, 5:00 a. m.". */
function getMovementSummary({ type, createdAt }: InventoryMovementRow) {
  const date = parseInventoryMovementDate(createdAt);
  const dateLabel = date
    ? `${formatShortDate(date)}, ${formatTime(date)}`
    : "Sin fecha";

  return `${getInventoryMovementTypeLabel(type)} · ${dateLabel}`;
}

const inventoryMovementColumns: Array<
  ColumnDef<ListFeatures, InventoryMovementRow>
> = [
  {
    id: "createdAt",
    accessorFn: (row) =>
      parseInventoryMovementDate(row.createdAt)?.getTime() ?? 0,
    header: "Fecha",
    cell: ({ row }) => {
      const createdAt = parseInventoryMovementDate(row.original.createdAt);

      if (!createdAt) {
        return <span className="text-muted-foreground">Sin fecha</span>;
      }

      return (
        <time
          dateTime={row.original.createdAt ?? undefined}
          className="tabular-nums"
        >
          {formatShortDate(createdAt)}{" "}
          <span className="text-muted-foreground">{formatTime(createdAt)}</span>
        </time>
      );
    },
    meta: {
      className: "whitespace-nowrap max-lg:hidden",
    },
  },
  {
    id: "product",
    accessorFn: (row) => row.productName,
    header: "Producto",
    sortFn: (first, second) =>
      productCollator.compare(
        first.original.productName,
        second.original.productName,
      ),
    cell: ({ row }) => (
      <DenseNameCell
        renderName={() => formatDisplayName(row.original.productName)}
        secondary={getMovementSummary(row.original)}
        secondarySlot="row-movement"
      />
    ),
    meta: { cardSlot: "title" },
  },
  {
    id: "type",
    accessorKey: "type",
    header: "Tipo",
    enableSorting: false,
    cell: ({ row }) => (
      <InventoryMovementTypeBadge type={row.original.type} />
    ),
    meta: { className: "max-lg:hidden" },
  },
  {
    id: "quantity",
    accessorKey: "quantity",
    header: "Cantidad",
    cell: ({ row }) => (
      <InventoryMovementQuantity quantity={row.original.quantity} />
    ),
    meta: {
      cardSlot: "highlight",
      className: "text-right",
      headerClassName: "text-right",
    },
  },
];

export { inventoryMovementColumns, inventoryMovementFeatures };
