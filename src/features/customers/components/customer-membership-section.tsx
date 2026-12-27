import { BadgeCheck } from "lucide-react";

import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui";
import { EmptyState } from "@/shared/ui/molecules/state-view";
import { formatDisplayName } from "@/shared/utils/display-text";
import type { CustomerMembership } from "@/features/customers/types/customer-history";

import {
  CustomerMembershipDate,
  CustomerMembershipStatusBadge,
} from "./customer-history-values";

type CustomerMembershipSectionProps = {
  membership: CustomerMembership | null;
};

/** Membresía vigente del cliente: plan, inicio, vencimiento y estado. */
function CustomerMembershipSection({
  membership,
}: CustomerMembershipSectionProps) {
  return (
    <section
      aria-labelledby="customer-membership-heading"
      className="space-y-3"
    >
      <div>
        <h2
          id="customer-membership-heading"
          className="text-lg font-semibold tracking-tight"
        >
          Membresía vigente
        </h2>
        <p className="text-sm text-muted-foreground">
          Plan activo y fechas de vigencia.
        </p>
      </div>

      {membership ? (
        <Table>
          <TableCaption className="sr-only">
            Membresía vigente del cliente
          </TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead>Plan</TableHead>
              <TableHead>Inicio</TableHead>
              <TableHead>Válida hasta</TableHead>
              <TableHead>Estado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell cardSlot="title" className="font-medium">
                {formatDisplayName(membership.planName)}
              </TableCell>
              <TableCell cardLabel="Inicio">
                <CustomerMembershipDate value={membership.startDate} />
              </TableCell>
              <TableCell cardLabel="Válida hasta">
                <CustomerMembershipDate value={membership.endDate} isExclusiveEnd />
              </TableCell>
              <TableCell cardSlot="highlight">
                <CustomerMembershipStatusBadge status={membership.status} />
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      ) : (
        <EmptyState
          icon={BadgeCheck}
          title="Sin membresía vigente"
          description="Cuando el cliente tenga una membresía activa, aparecerá aquí."
          compact
        />
      )}
    </section>
  );
}

export { CustomerMembershipSection };
