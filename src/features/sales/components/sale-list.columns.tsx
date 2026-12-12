import type { ColumnDef } from "@tanstack/react-table";
import { Link } from "react-router-dom";

import { MoneyAmount } from "@/shared/ui";
import { formatPersonName } from "@/shared/utils/display-text";
import { formatTime } from "@/shared/utils/format";
import {
  createListFeatures,
  type ListFeatures,
} from "@/shared/utils/table/list-features";

import type { SaleListRow } from "../utils/sale-list";
import { getSaleShortNumber } from "../utils/sale-list";
import {
  SaleListPaymentTypeBadge,
  SaleListStatusBadge,
} from "./sale-list-values";

/** Features of the sales table (once, at module level). */
const saleListFeatures = createListFeatures();

const saleListColumns: Array<ColumnDef<ListFeatures, SaleListRow>> = [
  {
    id: "number",
    accessorFn: (row) => getSaleShortNumber(row.id),
    header: "#",
    cell: ({ row }) => {
      const saleNumber = `#${getSaleShortNumber(row.original.id)}`;

      return (
        <Link
          to={`/ventas/${encodeURIComponent(row.original.id)}`}
          aria-label={`Ver venta ${saleNumber}`}
          title={row.original.id}
          className="inline-flex min-h-11 items-center rounded-sm font-medium tabular-nums underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {saleNumber}
        </Link>
      );
    },
  },
  {
    id: "createdAt",
    accessorFn: (row) => row.createdAtDate?.getTime() ?? 0,
    header: "Hora",
    cell: ({ row }) => {
      const createdAt = row.original.createdAtDate;

      if (!createdAt) {
        return <span className="text-muted-foreground">—</span>;
      }

      return (
        <time
          dateTime={row.original.createdAt ?? undefined}
          className="font-medium tabular-nums"
        >
          {formatTime(createdAt)}
        </time>
      );
    },
    meta: {
      className: "whitespace-nowrap",
    },
  },
  {
    id: "customer",
    accessorFn: (row) => row.customerName,
    header: "Cliente",
    cell: ({ row }) => (
      <span
        className={
          row.original.customerId ? "font-medium" : "text-muted-foreground"
        }
      >
        {formatPersonName(row.original.customerName)}
      </span>
    ),
  },
  {
    id: "paymentType",
    accessorKey: "paymentType",
    header: "Tipo",
    enableSorting: false,
    cell: ({ row }) => (
      <SaleListPaymentTypeBadge paymentType={row.original.paymentType} />
    ),
  },
  {
    id: "total",
    accessorKey: "total",
    header: "Total",
    cell: ({ row }) => (
      <MoneyAmount amount={row.original.total} className="font-medium" />
    ),
    meta: {
      className: "text-right",
      headerClassName: "text-right",
    },
  },
  {
    id: "status",
    accessorKey: "status",
    header: "Estado",
    enableSorting: false,
    cell: ({ row }) => <SaleListStatusBadge status={row.original.status} />,
  },
];

export { saleListColumns, saleListFeatures };
