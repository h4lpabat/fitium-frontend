import type { ColumnDef } from "@tanstack/react-table";

import { MoneyAmount } from "@/shared/ui";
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
    // Plain text until the sale detail screen (/ventas/:id) exists.
    cell: ({ row }) => (
      <span className="font-medium tabular-nums" title={row.original.id}>
        #{getSaleShortNumber(row.original.id)}
      </span>
    ),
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
        {row.original.customerName}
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
