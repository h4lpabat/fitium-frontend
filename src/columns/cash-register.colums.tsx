import type { ColumnDef, FilterFn } from "@tanstack/react-table";
import { Lock, Receipt } from "lucide-react";
import { Link } from "react-router-dom";

import {
  CashRegisterAmount,
  CashRegisterDifference,
  CashRegisterStatusBadge,
} from "@/components/cash-register-values";
import { Button } from "@/components/ui";
import {
  getCashRegisterDifference,
  getCashRegisterSearchValue,
  parseCashRegisterDate,
} from "@/lib/cash-register";
import { formatDate, formatTime } from "@/lib/format";
import type { CashRegisterHistoryRow } from "@/types/cash-register.type";

import type { features } from "./features";

export const cashRegisterGlobalFilterFn: FilterFn<
  typeof features,
  CashRegisterHistoryRow
> = (row, _columnId, filterValue) => {
  const query = String(filterValue ?? "")
    .trim()
    .toLocaleLowerCase("es");

  if (!query) {
    return true;
  }

  return getCashRegisterSearchValue(row.original).includes(query);
};

const cashRegisterColumns: Array<
  ColumnDef<typeof features, CashRegisterHistoryRow>
> = [
  {
    id: "openedAt",
    accessorFn: (row) =>
      parseCashRegisterDate(row.openedAt)?.getTime() ?? 0,
    header: "Apertura",
    cell: ({ row }) => {
      const openedAt = parseCashRegisterDate(row.original.openedAt);

      if (!openedAt) {
        return <span className="text-muted-foreground">—</span>;
      }

      return (
        <div className="space-y-0.5">
          <p className="font-medium">{formatDate(openedAt)}</p>
          <p className="text-xs text-muted-foreground">
            {formatTime(openedAt)}
          </p>
        </div>
      );
    },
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
    cell: ({ row }) => {
      const closedAt = parseCashRegisterDate(row.original.closedAt);

      if (!closedAt) {
        return <span className="text-muted-foreground">—</span>;
      }

      return (
        <div className="space-y-0.5">
          <p className="font-medium">{formatDate(closedAt)}</p>
          <p className="text-xs text-muted-foreground">
            {formatTime(closedAt)}
          </p>
        </div>
      );
    },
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

      if (register.resolvedStatus === "OPEN") {
        const openedAt = parseCashRegisterDate(register.openedAt);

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

      const openedAt = parseCashRegisterDate(register.openedAt);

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
