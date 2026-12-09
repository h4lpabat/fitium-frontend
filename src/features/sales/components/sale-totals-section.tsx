import { DetailItem, MoneyAmount } from "@/shared/ui";

import type { SaleDetailOutput } from "../api/sale-response";
import { getSaleRegisteredPaymentsAmount } from "../utils/sale-detail";

type SaleTotalsSectionProps = {
  sale: Pick<SaleDetailOutput, "total" | "pendingBalance" | "payments">;
};

/** Total of the sale, what was paid through its payments and what is owed. */
function SaleTotalsSection({ sale }: SaleTotalsSectionProps) {
  const paidAmount = getSaleRegisteredPaymentsAmount(sale.payments);

  return (
    <section aria-labelledby="sale-totals-heading" className="space-y-3">
      <div className="space-y-1">
        <h2
          id="sale-totals-heading"
          className="text-lg font-semibold tracking-tight"
        >
          Totales
        </h2>
        <p className="text-sm text-muted-foreground">
          Valor de la venta, lo pagado y lo que queda por cobrar.
        </p>
      </div>

      <dl className="grid gap-4 rounded-2xl bg-card p-5 shadow-sm ring-1 ring-black/[0.03] sm:grid-cols-3 dark:ring-white/[0.04]">
        <DetailItem
          label="Total"
          value={
            <MoneyAmount amount={sale.total} className="text-lg font-semibold" />
          }
        />
        <DetailItem
          label="Pagado"
          value={
            <MoneyAmount
              amount={paidAmount}
              tone="positive"
              className="text-lg font-semibold"
            />
          }
        />
        <DetailItem
          label="Saldo pendiente"
          value={
            <MoneyAmount
              amount={sale.pendingBalance}
              tone={sale.pendingBalance > 0 ? "negative" : "positive"}
              className="text-lg font-semibold"
            />
          }
        />
      </dl>
    </section>
  );
}

export { SaleTotalsSection };
