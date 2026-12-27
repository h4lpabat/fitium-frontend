import type { ColumnDef } from "@tanstack/react-table";
import { Lock, Receipt } from "lucide-react";
import { Link } from "react-router-dom";

import { createListFeatures } from "@/shared/utils/table/list-features";
import {
  CashRegisterAmount,
  CashRegisterDifference,
  CashRegisterStatusBadge,
} from "@/features/cash-register/components/cash-register-values";
import { Button } from "@/shared/ui";
import { formatCashRegisterNumber } from "@/features/cash-register/utils/cash-register-number";
import { DateTimeStack } from "@/shared/ui/atoms/date-time-stack";
import {
  getCashRegisterDifference,
  parseCashRegisterDate,
} from "@/features/cash-register/utils/cash-register";
import { formatDate } from "@/shared/utils/format";
import type { CashRegisterHistoryRow } from "@/features/cash-register/types/cash-register.type";

export type CashRegisterTableMeta = {
  onSelectRegister: (register: CashRegisterHistoryRow) => void;
};

export const cashRegisterFeatures = createListFeatures<CashRegisterTableMeta>();

function renderDateCell(value?: string | null) {
  const date = parseCashRegisterDate(value);

  if (!date) {
    return <span className="text-muted-foreground">—</span>;
  }

  return <DateTimeStack date={date} />;
}

const cashRegisterColumns: Array<
  ColumnDef<typeof cashRegisterFeatures, CashRegisterHistoryRow>
> = [
  {
    id: "registerNumber",
    accessorKey: "registerNumber",
    header: "Caja",
    // Same order as «Apertura», which already sorts.
    enableSorting: false,
    cell: ({ row }) => (
      <span className="font-medium whitespace-nowrap tabular-nums">
        {formatCashRegisterNumber(row.original.registerNumber)}
      </span>
    ),
  },
  {
    id: "openedAt",
    accessorFn: (row) => parseCashRegisterDate(row.openedAt)?.getTime() ?? 0,
    header: "Apertura",
    cell: ({ row }) => renderDateCell(row.original.openedAt),
  },
  {
    id: "status",
    accessorKey: "resolvedStatus",
    header: "Estado",
    enableSorting: false,
    cell: ({ row }) => (
      <CashRegisterStatusBadge status={row.original.resolvedStatus} />
    ),
  },
  {
    id: "initialAmount",
    accessorKey: "initialAmount",
    header: "Monto inicial",
    cell: ({ row }) => (
      <CashRegisterAmount
        amount={row.original.initialAmount}
        className="font-medium"
      />
    ),
    meta: {
      className: "text-right",
      headerClassName: "text-right",
    },
  },
  {
    id: "difference",
    header: "Diferencia",
    enableSorting: false,
    cell: ({ row }) => (
      <CashRegisterDifference
        difference={getCashRegisterDifference(row.original)}
      />
    ),
    meta: {
      className: "hidden text-right lg:table-cell",
      headerClassName: "hidden text-right lg:table-cell",
    },
  },
  {
    id: "closedAt",
    accessorKey: "closedAt",
    header: "Cierre",
    enableSorting: false,
    cell: ({ row }) => renderDateCell(row.original.closedAt),
    meta: {
      className: "hidden md:table-cell",
      headerClassName: "hidden md:table-cell",
    },
  },
  {
    id: "actions",
    header: "Acciones",
    enableSorting: false,
    cell: ({ row, table }) => {
      const register = row.original;
      const openedAt = parseCashRegisterDate(register.openedAt);

      if (register.resolvedStatus === "OPEN") {
        return (
          <div className="flex justify-end">
            <Button asChild variant="outline" size="sm">
              <Link
                to={`/cerrar/${register.id}`}
                aria-label={`Cerrar caja: turno abierto el ${
                  openedAt ? formatDate(openedAt) : "turno actual"
                }`}
              >
                <Lock />
                Cerrar caja
              </Link>
            </Button>
          </div>
        );
      }

      return (
        <div className="flex justify-end">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => table.options.meta?.onSelectRegister(register)}
            aria-label={`Ver detalle del turno ${
              openedAt ? `abierto el ${formatDate(openedAt)}` : "registrado"
            }`}
          >
            <Receipt />
            Detalle
          </Button>
        </div>
      );
    },
    meta: {
      className: "text-right",
      headerClassName: "text-right",
    },
  },
];

export { cashRegisterColumns };
