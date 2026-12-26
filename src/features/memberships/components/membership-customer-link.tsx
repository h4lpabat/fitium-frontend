import { UserRound } from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/shared/ui/atoms/button";

import type { MembershipListRow } from "../types/membership";

/** Tells the profile links of each row apart for screen readers. */
function getCustomerProfileLinkLabel(row: MembershipListRow): string {
  const displayName = row.customerDisplayName;

  if (!row.isCustomerFound || !displayName) {
    return "Ver ficha del cliente";
  }

  return `Ver ficha de ${displayName}`;
}

/** Link to the profile of the customer of a membership row. */
function MembershipCustomerLink({ row }: { row: MembershipListRow }) {
  return (
    <Button asChild variant="ghost" size="sm">
      <Link
        to={`/clientes/${row.customerId}`}
        aria-label={getCustomerProfileLinkLabel(row)}
      >
        <UserRound aria-hidden="true" />
        Ver ficha
      </Link>
    </Button>
  );
}

export { MembershipCustomerLink };
