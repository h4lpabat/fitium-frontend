import { DetailItem, MoneyAmount } from "@/shared/ui";

import type { SaleDetailOutput } from "../api/sale-response";
import { getSaleRegisteredPaymentsAmount } from "../utils/sale-detail";

type SaleTotalsSectionProps = {
  sale: Pick<
    SaleDetailOutput,
    "status" | "total" | "pendingBalance" | "payments"
  >;
};

const TOTAL_AMOUNT_CLASS_NAME = "text-lg font-semibold";

function ActiveSaleTotals({ sale }: SaleTotalsSectionProps) {
  return (
    <>
      <DetailItem
        label="Pagado"
        value={
          <MoneyAmount
            amount={getSaleRegisteredPaymentsAmount(sale.payments)}
            tone="positive"
            className={TOTAL_AMOUNT_CLASS_NAME}
          />
        }
      />
      <DetailItem
        label="Saldo pendiente"
        value={
          <MoneyAmount
            amount={sale.pendingBalance}
            tone={sale.pendingBalance > 0 ? "negative" : "positive"}
            className={TOTAL_AMOUNT_CLASS_NAME}
          />
        }
      />
    </>
  );
}

/**
 * Cancelled sale: the backend keeps `pendingBalance` and the payments only as
 * history. Nothing is owed, and the payments no longer count in the cash
 * register (expected cash, summary, closing). No refund is recorded.
 */
function CancelledSaleTotals({ sale }: SaleTotalsSectionProps) {
  return (
    <>
      <DetailItem
        label="Pagos excluidos de la caja"
        value={
          <MoneyAmount
            amount={getSaleRegisteredPaymentsAmount(sale.payments)}
            className={`${TOTAL_AMOUNT_CLASS_NAME} text-muted-foreground`}
          />
        }
      />
      <DetailItem
        label="Saldo por cobrar"
        value={
          <span className="text-muted-foreground">Sin saldo: venta anulada</span>
        }
      />
    </>
  );
}

/** Total of the sale, what was paid through its payments and what is owed. */
function SaleTotalsSection({ sale }: SaleTotalsSectionProps) {
  const isCancelled = sale.status === "CANCELLED";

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
          {isCancelled
            ? "Al anular la venta, sus pagos dejan de contar en el efectivo esperado y en el cierre de caja."
            : "Valor de la venta, lo pagado y lo que queda por cobrar."}
        </p>
      </div>

      <dl className="grid gap-4 rounded-2xl bg-card p-5 shadow-sm ring-1 ring-black/[0.03] sm:grid-cols-3 dark:ring-white/[0.04]">
        <DetailItem
          label="Total"
          value={
            <MoneyAmount
              amount={sale.total}
              className={TOTAL_AMOUNT_CLASS_NAME}
            />
          }
        />
        {isCancelled ? (
          <CancelledSaleTotals sale={sale} />
        ) : (
          <ActiveSaleTotals sale={sale} />
        )}
      </dl>
    </section>
  );
}

export { SaleTotalsSection };
