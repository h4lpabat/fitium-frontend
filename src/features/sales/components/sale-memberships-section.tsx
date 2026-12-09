import { MembershipDate } from "@/features/memberships";
import { DetailItem } from "@/shared/ui";

import type {
  SaleItemOutput,
  SaleMembershipOutput,
} from "../api/sale-response";
import { getSaleMembershipPlanName } from "../utils/sale-detail";

type SaleMembershipsSectionProps = {
  memberships: SaleMembershipOutput[];
  saleItems: SaleItemOutput[];
};

/**
 * Memberships created by the sale with their plan and validity. Days are
 * Bogota calendar days; the end shown is the last day with access (the
 * backend `endDate` is exclusive).
 */
function SaleMembershipsSection({
  memberships,
  saleItems,
}: SaleMembershipsSectionProps) {
  if (memberships.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="sale-memberships-heading" className="space-y-3">
      <div className="space-y-1">
        <h2
          id="sale-memberships-heading"
          className="text-lg font-semibold tracking-tight"
        >
          Membresía de la venta
        </h2>
        <p className="text-sm text-muted-foreground">
          Plan y días de vigencia de la membresía creada con esta venta.
        </p>
      </div>

      {memberships.map((membership) => (
        <dl
          key={membership.id}
          className="grid gap-4 rounded-2xl bg-card p-5 shadow-sm ring-1 ring-black/[0.03] sm:grid-cols-3 dark:ring-white/[0.04]"
        >
          <DetailItem
            label="Plan"
            value={getSaleMembershipPlanName(saleItems, membership.planId)}
          />
          <DetailItem
            label="Desde"
            value={<MembershipDate value={membership.startDate} />}
          />
          <DetailItem
            label="Último día con acceso"
            value={<MembershipDate value={membership.endDate} isExclusiveEnd />}
          />
        </dl>
      ))}
    </section>
  );
}

export { SaleMembershipsSection };
