import type { ReactNode } from "react";
import { Clock3, CreditCard, ReceiptText, ShoppingCart, UserPlus, Wallet } from "lucide-react";

import { MoneyAmount } from "@/shared/ui/atoms/money-amount";
import { StatCard } from "@/shared/ui/atoms/stat-card";
import { cn } from "@/shared/utils/utils";

import type { DashboardSummary } from "../types/dashboard";
import { formatInteger } from "../utils/dashboard-format";
import { ChangeIndicator } from "./change-indicator";

type DashboardKpisProps = {
  id?: string;
  summary: DashboardSummary;
  /** `true` while the figures still belong to the previously selected period. */
  isPlaceholderData: boolean;
};

function KpiHint({ comparison, detail }: { comparison: ReactNode; detail: ReactNode }) {
  return (
    <span className="flex flex-col gap-1">
      {comparison}
      <span>{detail}</span>
    </span>
  );
}

function describeExpiringCustomers(expiringSoonCount: number): string {
  return expiringSoonCount === 1
    ? "1 cliente vence en los próximos 7 días y aún no renovó."
    : `${formatInteger(expiringSoonCount)} clientes vencen en los próximos 7 días y aún no renovaron.`;
}

/** Headline figures of the period with their change against the previous one. */
function DashboardKpis({ id, summary, isPlaceholderData }: DashboardKpisProps) {
  const { revenue, sales, customers, memberships } = summary;
  const noPreviousSales = "Sin ventas en el periodo anterior para comparar";
  // Only the period figures dim while the new period loads; the snapshots of
  // today (accounts receivable, active memberships) do not depend on it.
  const periodCardClass = cn(
    "transition-opacity duration-200",
    isPlaceholderData && "opacity-60",
  );

  return (
    <section
      id={id}
      aria-label="Indicadores del periodo"
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
    >
      <div aria-busy={isPlaceholderData} className="contents">
        <StatCard
          className={periodCardClass}
          label="Dinero cobrado"
          value={<MoneyAmount amount={revenue.paymentsReceived} />}
          icon={Wallet}
          hint={
            <KpiHint
              comparison={
                <ChangeIndicator
                  value={revenue.paymentsReceivedChangePct}
                  previousValue={revenue.previousPaymentsReceived}
                  zeroPreviousMessage="Sin cobros en el periodo anterior para comparar"
                />
              }
              detail="Pagos de ventas no anuladas."
            />
          }
        />
        <StatCard
          className={periodCardClass}
          label="Dinero facturado"
          value={<MoneyAmount amount={revenue.salesTotal} />}
          icon={ReceiptText}
          hint={
            <KpiHint
              comparison={
                <ChangeIndicator
                  value={revenue.salesTotalChangePct}
                  previousValue={revenue.previousSalesTotal}
                  zeroPreviousMessage={noPreviousSales}
                />
              }
              detail="Total vendido en el periodo."
            />
          }
        />
        <StatCard
          className={periodCardClass}
          label="Ventas"
          value={formatInteger(sales.count)}
          icon={ShoppingCart}
          hint={
            <KpiHint
              comparison={
                <ChangeIndicator
                  value={sales.countChangePct}
                  previousValue={sales.previousCount}
                  zeroPreviousMessage={noPreviousSales}
                />
              }
              detail={
                <>
                  Ticket promedio: <MoneyAmount amount={sales.averageTicket} className="font-medium" />
                </>
              }
            />
          }
        />
        <StatCard
          className={periodCardClass}
          label="Clientes nuevos"
          value={formatInteger(customers.newCount)}
          icon={UserPlus}
          hint={
            <KpiHint
              comparison={
                <ChangeIndicator
                  value={customers.newCountChangePct}
                  previousValue={customers.previousNewCount}
                  zeroPreviousMessage="Sin clientes nuevos en el periodo anterior para comparar"
                />
              }
              detail="Altas registradas en el periodo."
            />
          }
        />
      </div>
      <StatCard
        label="Cuentas por cobrar"
        value={<MoneyAmount amount={summary.accountsReceivable} />}
        icon={Clock3}
        hint="Saldo pendiente de todas las ventas a plazos."
      />
      <StatCard
        label="Clientes con membresía activa"
        value={formatInteger(memberships.activeCount)}
        icon={CreditCard}
        hint={describeExpiringCustomers(memberships.expiringSoonCount)}
      />
    </section>
  );
}

export { DashboardKpis };
