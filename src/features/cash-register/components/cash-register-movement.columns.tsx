import type { ColumnDef } from "@tanstack/react-table";
import { Link } from "react-router-dom";

import {
  CashRegisterMovementAmount,
  CashRegisterMovementKindCell,
} from "@/features/cash-register/components/cash-register-movement-values";
import type { CashRegisterMovement } from "@/features/cash-register/types/cash-register.type";
import {
  getCashRegisterMovementKindLabel,
  getCashRegisterMovementTimestamp,
} from "@/features/cash-register/utils/cash-register-movements";
import { formatSaleNumber, getSalePaymentMethodLabel } from "@/features/sales";
import { DateTimeStack } from "@/shared/ui/atoms/date-time-stack";
import { parseApiDate } from "@/shared/utils/date";
import { formatCurrency } from "@/shared/utils/format";
import {
  createListFeatures,
  type ListFeatures,
} from "@/shared/utils/table/list-features";

/** Features of the movements table (created once, at module level). */
const cashRegisterMovementFeatures = createListFeatures();

function getMovementMethodLabel(movement: CashRegisterMovement): string {
  return movement.method ? getSalePaymentMethodLabel(movement.method) : "";
}

/** Text the search matches: kind, sale number, method and amount. */
function getCashRegisterMovementSearchText(
  movement: CashRegisterMovement,
): string {
  return [
    getCashRegisterMovementKindLabel(movement.kind),
    formatSaleNumber(movement.saleNumber),
    // Also without zeros: «45» and «V-45» find V-000045.
    String(movement.saleNumber),
    `V-${movement.saleNumber}`,
    getMovementMethodLabel(movement),
    formatCurrency(movement.amount),
    movement.isExcludedFromTotals ? "anulada" : "",
  ].join(" ");
}

const cashRegisterMovementColumns: Array<
  ColumnDef<ListFeatures, CashRegisterMovement>
> = [
  {
    id: "occurredAt",
    accessorFn: (movement) => getCashRegisterMovementTimestamp(movement),
    header: "Fecha y hora",
    cell: ({ row }) => {
      const occurredAt = parseApiDate(row.original.occurredAt);

      if (!occurredAt || !row.original.occurredAt) {
        return <span className="text-muted-foreground">Sin fecha</span>;
      }

      return (
        <DateTimeStack
          date={occurredAt}
          dateTime={row.original.occurredAt}
          className="tabular-nums"
        />
      );
    },
    meta: { className: "whitespace-nowrap" },
  },
  {
    id: "kind",
    accessorFn: (movement) => getCashRegisterMovementKindLabel(movement.kind),
    header: "Movimiento",
    enableSorting: false,
    cell: ({ row }) => <CashRegisterMovementKindCell movement={row.original} />,
    meta: { cardSlot: "title" },
  },
  {
    id: "sale",
    accessorKey: "saleNumber",
    header: "Venta",
    cell: ({ row }) => {
      const saleNumber = formatSaleNumber(row.original.saleNumber);

      return (
        <Link
          to={`/ventas/${encodeURIComponent(row.original.saleId)}`}
          aria-label={`Ver venta ${saleNumber}`}
          className="inline-flex min-h-11 items-center rounded-sm font-medium tabular-nums underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {saleNumber}
        </Link>
      );
    },
  },
  {
    id: "method",
    accessorFn: getMovementMethodLabel,
    header: "Método",
    enableSorting: false,
    cell: ({ row }) =>
      row.original.method ? (
        getSalePaymentMethodLabel(row.original.method)
      ) : (
        <span className="text-muted-foreground">Sin pago</span>
      ),
  },
  {
    id: "amount",
    accessorKey: "amount",
    header: "Monto",
    cell: ({ row }) => <CashRegisterMovementAmount movement={row.original} />,
    meta: { cardSlot: "highlight", className: "text-right", headerClassName: "text-right" },
  },
];

export {
  cashRegisterMovementColumns,
  cashRegisterMovementFeatures,
  getCashRegisterMovementSearchText,
};
