import type { ColumnDef } from "@tanstack/react-table";
import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

import { MoneyAmount } from "@/shared/ui";
import { formatTime } from "@/shared/utils/format";
import {
  createListFeatures,
  type ListFeatures,
} from "@/shared/utils/table/list-features";

import type { SaleListRow } from "../utils/sale-list";
import { formatSaleNumber } from "../utils/sale-number";
import {
  SaleListPaymentTypeBadge,
  SaleListStatusBadge,
} from "./sale-list-values";

/** Features of the sales table (once, at module level). */
const saleListFeatures = createListFeatures();

const saleListColumns: Array<ColumnDef<ListFeatures, SaleListRow>> = [
  {
    id: "number",
    accessorKey: "saleNumber",
    header: "#",
    cell: ({ row }) => {
      const saleNumber = formatSaleNumber(row.original.saleNumber);

      return (
        <Link
          to={`/ventas/${encodeURIComponent(row.original.id)}`}
          aria-label={`Ver venta ${saleNumber}`}
          // The link covers the whole card on narrow screens.
          className="inline-flex min-h-11 items-center gap-1 rounded-sm max-lg:-my-2 max-lg:after:absolute max-lg:after:inset-0 max-lg:after:rounded-xl font-medium tabular-nums underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {saleNumber}
          <ChevronRight
            className="size-4 text-muted-foreground lg:hidden"
            aria-hidden="true"
          />
        </Link>
      );
    },
    meta: { cardSlot: "title", cardLabel: "Número de venta" },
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
        {row.original.customerDisplayName}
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
      cardSlot: "highlight",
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
