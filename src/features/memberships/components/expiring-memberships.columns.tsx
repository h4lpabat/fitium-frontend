import type { ColumnDef } from "@tanstack/react-table";

import { formatDisplayName } from "@/shared/utils/display-text";
import { createListFeatures } from "@/shared/utils/table/list-features";

import type { MembershipListRow } from "../types/membership";
import { MembershipCustomerLink } from "./membership-customer-link";
import { MembershipDate } from "./membership-date";

const expiringMembershipFeatures = createListFeatures();

const expiringMembershipCollator = new Intl.Collator("es", {
  sensitivity: "base",
});

const expiringMembershipColumns: Array<
  ColumnDef<typeof expiringMembershipFeatures, MembershipListRow>
> = [
  {
    id: "customer",
    accessorFn: (row) => row.customerName,
    header: "Cliente",
    sortFn: (first, second) =>
      expiringMembershipCollator.compare(
        first.original.customerName,
        second.original.customerName,
      ),
    cell: ({ row }) => (
      <span className="font-medium">
        {row.original.customerDisplayName}
      </span>
    ),
    meta: { cardSlot: "title" },
  },
  {
    id: "plan",
    accessorFn: (row) => row.planName,
    header: "Plan",
    sortFn: (first, second) =>
      expiringMembershipCollator.compare(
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
    header: "Vence",
    sortFn: (first, second) =>
      first.original.endDate.localeCompare(second.original.endDate),
    cell: ({ row }) => (
      <MembershipDate value={row.original.endDate} isExclusiveEnd />
    ),
  },
  {
    id: "phone",
    accessorFn: (row) => row.customerPhone ?? "",
    header: "Teléfono",
    sortFn: (first, second) =>
      expiringMembershipCollator.compare(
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

export { expiringMembershipColumns, expiringMembershipFeatures };
