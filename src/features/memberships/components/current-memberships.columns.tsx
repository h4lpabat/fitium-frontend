import type { ColumnDef } from "@tanstack/react-table";

import {
  formatDisplayName,
  formatPersonName,
} from "@/shared/utils/display-text";
import { createListFeatures } from "@/shared/utils/table/list-features";

import type { MembershipListRow } from "../types/membership";
import { MembershipDate } from "./membership-date";

const currentMembershipFeatures = createListFeatures();

const currentMembershipCollator = new Intl.Collator("es", {
  sensitivity: "base",
});

const currentMembershipColumns: Array<
  ColumnDef<typeof currentMembershipFeatures, MembershipListRow>
> = [
  {
    id: "customer",
    accessorFn: (row) => row.customerName,
    header: "Cliente",
    sortFn: (first, second) =>
      currentMembershipCollator.compare(
        first.original.customerName,
        second.original.customerName,
      ),
    cell: ({ row }) => (
      <span className="font-medium">
        {formatPersonName(row.original.customerName)}
      </span>
    ),
  },
  {
    id: "plan",
    accessorFn: (row) => row.planName,
    header: "Plan",
    sortFn: (first, second) =>
      currentMembershipCollator.compare(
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
    id: "startDate",
    accessorFn: (row) => row.startDate,
    header: "Inicio",
    sortFn: (first, second) =>
      first.original.startDate.localeCompare(second.original.startDate),
    cell: ({ row }) => <MembershipDate value={row.original.startDate} />,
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
];

export { currentMembershipColumns, currentMembershipFeatures };
