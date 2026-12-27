import { MoneyAmount } from "@/shared/ui/atoms/money-amount";
import { cn } from "@/shared/utils/utils";

import type { DashboardPaymentMethod, PaymentMethodTotal, PaymentsByMethod } from "../types/dashboard";
import { formatInteger, formatPercentage, getVisiblePaymentMethods } from "../utils/dashboard-format";

const PAYMENT_METHOD_DISPLAY: Record<
  DashboardPaymentMethod,
  { label: string; swatchClass: string; colorVariable: string }
> = {
  CASH: { label: "Efectivo", swatchClass: "bg-chart-1", colorVariable: "var(--chart-1)" },
  CARD: { label: "Tarjeta", swatchClass: "bg-chart-3", colorVariable: "var(--chart-3)" },
  TRANSFER: { label: "Transferencia", swatchClass: "bg-chart-4", colorVariable: "var(--chart-4)" },
};

function buildDonutGradient(total: number, paymentMethods: PaymentMethodTotal[]): string {
  const paidMethods = paymentMethods.filter((paymentMethod) => paymentMethod.amount > 0);

  if (total <= 0 || paidMethods.length === 0) return "var(--muted)";

  let accumulatedAmount = 0;
  const segments = paidMethods.map((paymentMethod) => {
    const startPercent = (accumulatedAmount / total) * 100;
    accumulatedAmount += paymentMethod.amount;
    const endPercent = (accumulatedAmount / total) * 100;

    return `${PAYMENT_METHOD_DISPLAY[paymentMethod.method].colorVariable} ${startPercent}% ${endPercent}%`;
  });

  return `conic-gradient(${segments.join(", ")})`;
}

/** Share of the money received by payment method (donut + legend list). */
function PaymentsByMethodChart({ payments }: { payments: PaymentsByMethod }) {
  const visibleMethods = getVisiblePaymentMethods(payments);
  const chartDescription = visibleMethods
    .filter((paymentMethod) => paymentMethod.amount > 0)
    .map(
      (paymentMethod) =>
        `${PAYMENT_METHOD_DISPLAY[paymentMethod.method].label} ${formatPercentage(paymentMethod.percentage)}`,
    )
    .join(", ");

  return (
    <div className="flex flex-col items-center gap-5">
      <div
        role="img"
        aria-label={`Pagos por método: ${chartDescription}.`}
        className="relative size-40 shrink-0 rounded-full"
        style={{ background: buildDonutGradient(payments.total, visibleMethods) }}
      >
        <div className="absolute inset-7 grid place-items-center rounded-full bg-card px-2 text-center ring-1 ring-border/60">
          <div>
            <p className="text-xs text-muted-foreground">Recibido</p>
            <MoneyAmount amount={payments.total} className="text-sm font-semibold" />
          </div>
        </div>
      </div>

      <ul className="w-full space-y-2" aria-label="Pagos por método">
        {visibleMethods.map((paymentMethod) => {
          const display = PAYMENT_METHOD_DISPLAY[paymentMethod.method];

          return (
            <li key={paymentMethod.method} className="flex items-center justify-between gap-x-3 text-sm max-sm:flex-wrap">
              <span className="inline-flex min-w-0 items-center gap-2">
                <span className={cn("size-2.5 shrink-0 rounded-sm", display.swatchClass)} aria-hidden="true" />
                <span className="truncate">{display.label}</span>
              </span>
              <span className="flex shrink-0 items-baseline gap-2 tabular-nums max-sm:ml-auto">
                <span className="text-xs text-muted-foreground">
                  {formatPercentage(paymentMethod.percentage)}
                </span>
                <MoneyAmount amount={paymentMethod.amount} className="font-medium" />
              </span>
            </li>
          );
        })}
      </ul>

      <p className="w-full text-xs text-muted-foreground">
        {formatInteger(payments.count)} {payments.count === 1 ? "pago registrado" : "pagos registrados"} en
        el periodo.
      </p>
    </div>
  );
}

export { PaymentsByMethodChart };
