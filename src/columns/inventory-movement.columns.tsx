import type { ColumnDef } from "@tanstack/react-table";

import { DateTimeStack } from "@/components/values/date-time-stack";
import {
  InventoryMovementQuantity,
  InventoryMovementTypeBadge,
} from "@/components/inventory-movement-values";
import { parseInventoryMovementDate } from "@/lib/inventory";
import type { InventoryMovementRow } from "@/types/inventory.type";

import { createListFeatures, type ListFeatures } from "./list-features";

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

export { inventoryMovementColumns, inventoryMovementFeatures };
