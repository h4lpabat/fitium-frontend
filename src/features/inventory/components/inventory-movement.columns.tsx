import type { ColumnDef } from "@tanstack/react-table";

import {
  InventoryMovementQuantity,
  InventoryMovementTypeBadge,
} from "@/features/inventory/components/inventory-movement-values";
import type { InventoryMovementRow } from "@/features/inventory/types/inventory.type";
import { parseInventoryMovementDate } from "@/features/inventory/utils/inventory";
import { formatDisplayName } from "@/shared/utils/display-text";
import { DateTimeStack } from "@/shared/ui/atoms/date-time-stack";
import {
  createListFeatures,
  type ListFeatures,
} from "@/shared/utils/table/list-features";

/** Features de la tabla de movimientos (una sola vez, a nivel de módulo). */
const inventoryMovementFeatures = createListFeatures();

const productCollator = new Intl.Collator("es", { sensitivity: "base" });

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
        <DateTimeStack
          date={createdAt}
          dateTime={row.original.createdAt ?? undefined}
        />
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
      <span className="font-medium">
        {formatDisplayName(row.original.productName)}
      </span>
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
