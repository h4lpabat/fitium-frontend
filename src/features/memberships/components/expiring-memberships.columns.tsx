import type { ColumnDef } from "@tanstack/react-table";
import { UserRound } from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/shared/ui/atoms/button";
import {
  formatDisplayName,
  formatPersonName,
} from "@/shared/utils/display-text";
import { createListFeatures } from "@/shared/utils/table/list-features";

import type { MembershipListRow } from "../types/membership";
import { UNAVAILABLE_CUSTOMER_NAME } from "../utils/membership";
import { MembershipDate } from "./membership-date";

const expiringMembershipFeatures = createListFeatures();

/** Tells the profile links of each row apart for screen readers. */
function getCustomerProfileLinkLabel(customerName: string): string {
  const displayName = formatPersonName(customerName);

  if (!displayName || customerName === UNAVAILABLE_CUSTOMER_NAME) {
    return "Ver ficha del cliente";
  }

  return `Ver ficha de ${displayName}`;
}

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
        {formatPersonName(row.original.customerName)}
      </span>
    ),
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
    cell: ({ row }) => (
      <Button asChild variant="ghost" size="sm">
        <Link
          to={`/clientes/${row.original.customerId}`}
          aria-label={getCustomerProfileLinkLabel(row.original.customerName)}
        >
          <UserRound aria-hidden="true" />
          Ver ficha
        </Link>
      </Button>
    ),
    meta: {
      className: "text-right",
      headerClassName: "text-right",
    },
  },
];

export { expiringMembershipColumns, expiringMembershipFeatures };
