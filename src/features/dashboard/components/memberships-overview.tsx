import { MoneyAmount } from "@/shared/ui/atoms/money-amount";
import { formatDisplayName } from "@/shared/utils/display-text";

import type { MembershipsOverview } from "../types/dashboard";
import { formatInteger } from "../utils/dashboard-format";
import { StatBlock } from "./stat-block";

/** Memberships: who has access today, who is about to lose it, and plan sales. */
function MembershipsOverviewContent({ memberships }: { memberships: MembershipsOverview }) {
  return (
    <div className="space-y-5">
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <StatBlock
          label="Clientes con membresía activa"
          value={formatInteger(memberships.activeCount)}
          hint="Con acceso hoy"
        />
        <StatBlock
          label="Clientes por vencer"
          value={formatInteger(memberships.expiringSoonCount)}
          hint={`En los próximos ${memberships.expiringSoonDays} días, sin contar quienes ya renovaron`}
          toneClass={memberships.expiringSoonCount > 0 ? "text-warning" : undefined}
        />
        <StatBlock
          label="Membresías nuevas"
          value={formatInteger(memberships.newCount)}
          hint="Vendidas en el periodo"
        />
        <StatBlock
          label="Membresías canceladas"
          value={formatInteger(memberships.cancelledCount)}
          hint="En el periodo"
        />
      </dl>

      <div className="space-y-2">
        <h3 className="text-sm font-medium">Ingresos por plan</h3>

        {memberships.revenueByPlan.length === 0 ? (
          <p className="text-sm text-muted-foreground">Sin ventas de planes en el periodo.</p>
        ) : (
          <ul className="space-y-2" aria-label="Ingresos por plan">
            {memberships.revenueByPlan.map((plan) => (
              <li key={plan.planId} className="flex items-baseline justify-between gap-x-3 text-sm max-sm:flex-wrap">
                <span className="min-w-0 wrap-anywhere max-sm:grow max-sm:basis-32 sm:truncate">{formatDisplayName(plan.name)}</span>
                <span className="flex shrink-0 items-baseline gap-2 max-sm:ml-auto">
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {formatInteger(plan.count)} {plan.count === 1 ? "vendida" : "vendidas"}
                  </span>
                  <MoneyAmount amount={plan.revenue} className="font-medium" />
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export { MembershipsOverviewContent };
