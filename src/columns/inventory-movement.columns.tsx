import type { ColumnDef } from "@tanstack/react-table";

import {
  InventoryMovementQuantity,
  InventoryMovementTypeBadge,
} from "@/components/inventory-movement-values";
import { formatDate, formatTime } from "@/lib/format";
import { parseInventoryMovementDate } from "@/lib/inventory";
import type { InventoryMovementRow } from "@/types/inventory.type";

import type { inventoryMovementFeatures } from "./inventory-movement.features";

const productCollator = new Intl.Collator("es", { sensitivity: "base" });

const inventoryMovementColumns: Array<
  ColumnDef<typeof inventoryMovementFeatures, InventoryMovementRow>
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
          className="block space-y-0.5"
        >
          <span className="block font-medium">{formatDate(createdAt)}</span>
          <span className="block text-xs text-muted-foreground">
            {formatTime(createdAt)}
          </span>
        </time>
      );
    },
    meta: {
      className: "whitespace-nowrap",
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
      <span className="font-medium">{row.original.productName}</span>
    ),
  },
  {
    id: "type",
    accessorKey: "type",
    header: "Tipo",
    enableSorting: false,
    cell: ({ row }) => (
      <InventoryMovementTypeBadge type={row.original.type} />
    ),
  },
  {
    id: "quantity",
    accessorKey: "quantity",
    header: "Cantidad",
    cell: ({ row }) => (
      <InventoryMovementQuantity quantity={row.original.quantity} />
    ),
    meta: {
      className: "text-right",
      headerClassName: "text-right",
    },
  },
];

export { inventoryMovementColumns };
