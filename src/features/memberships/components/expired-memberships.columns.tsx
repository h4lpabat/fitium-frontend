import type { ColumnDef } from "@tanstack/react-table";

import { Badge } from "@/shared/ui/atoms/badge";
import { formatDisplayName } from "@/shared/utils/display-text";
import { createListFeatures } from "@/shared/utils/table/list-features";

import type { ExpiredMembershipListRow } from "../types/membership";
import { MembershipCustomerLink } from "./membership-customer-link";
import { MembershipDate } from "./membership-date";

const expiredMembershipFeatures = createListFeatures();

const expiredMembershipCollator = new Intl.Collator("es", {
  sensitivity: "base",
});

function formatDaysSinceExpiration(days: number | null): string {
  if (days === null) {
    return "—";
  }

  return days === 1 ? "Hace 1 día" : `Hace ${days} días`;
}

/** Text searched for each row: customer name and phone. */
function getExpiredMembershipSearchText(row: ExpiredMembershipListRow): string {
  return [row.customerName, row.customerPhone].filter(Boolean).join(" ");
}

const expiredMembershipColumns: Array<
  ColumnDef<typeof expiredMembershipFeatures, ExpiredMembershipListRow>
> = [
  {
    id: "customer",
    accessorFn: (row) => row.customerName,
    header: "Cliente",
    sortFn: (first, second) =>
      expiredMembershipCollator.compare(
        first.original.customerName,
        second.original.customerName,
      ),
    cell: ({ row }) => (
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium">{row.original.customerDisplayName}</span>
        {row.original.isCustomerInactive ? (
          <Badge variant="secondary">Cliente inactivo</Badge>
        ) : null}
      </div>
    ),
    meta: { cardSlot: "title" },
  },
  {
    id: "plan",
    accessorFn: (row) => row.planName,
    header: "Plan",
    sortFn: (first, second) =>
      expiredMembershipCollator.compare(
        first.original.planName,
        second.original.planName,
      ),
    cell: ({ row }) => (
      <span className="text-muted-foreground">
        {formatDisplayName(row.original.planName)}
      </span>
    ),
  },
  {
    id: "endDate",
    accessorFn: (row) => row.endDate,
    header: "Venció",
    sortFn: (first, second) =>
      first.original.endDate.localeCompare(second.original.endDate),
    cell: ({ row }) => (
      <div className="space-y-1">
        <p className="whitespace-nowrap font-medium tabular-nums">
          {formatDaysSinceExpiration(row.original.daysSinceExpiration)}
        </p>
        <p className="text-sm text-muted-foreground">
          <MembershipDate value={row.original.endDate} isExclusiveEnd />
        </p>
      </div>
    ),
  },
  {
    id: "phone",
    accessorFn: (row) => row.customerPhone ?? "",
    header: "Teléfono",
    sortFn: (first, second) =>
      expiredMembershipCollator.compare(
        first.original.customerPhone ?? "",
        second.original.customerPhone ?? "",
      ),
    cell: ({ row }) => (
      <span className="whitespace-nowrap text-muted-foreground">
        {row.original.customerPhone || "—"}
      </span>
    ),
  },
  {
    id: "actions",
    header: "Acciones",
    enableSorting: false,
    cell: ({ row }) => <MembershipCustomerLink row={row.original} />,
    meta: {
      cardSlot: "actions",
      className: "text-right",
      headerClassName: "text-right",
    },
  },
];

export {
  expiredMembershipColumns,
  expiredMembershipFeatures,
  getExpiredMembershipSearchText,
};
