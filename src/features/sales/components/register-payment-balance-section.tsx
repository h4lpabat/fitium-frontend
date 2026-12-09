import { DetailItem, MoneyAmount } from "@/shared/ui";

import type { SaleDetailOutput } from "../api/sale-response";
import { getSaleRegisteredPaymentsAmount } from "../utils/sale-detail";
import { SaleCustomerValue } from "./sale-customer-value";

type RegisterPaymentBalanceSectionProps = {
  sale: Pick<SaleDetailOutput, "customerId" | "total" | "pendingBalance" | "payments">;
};

const AMOUNT_CLASS_NAME = "text-lg font-semibold";

/** Who owes, how much the sale was, what is paid and what is left. */
function RegisterPaymentBalanceSection({ sale }: RegisterPaymentBalanceSectionProps) {
  return (
    <section
      aria-labelledby="register-payment-balance-heading"
      className="space-y-4 rounded-2xl bg-card p-6 shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]"
    >
      <h2
        id="register-payment-balance-heading"
        className="text-lg font-semibold tracking-tight"
      >
        Saldo de la venta
      </h2>
      <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
        <DetailItem
          label="Cliente"
          value={<SaleCustomerValue customerId={sale.customerId} />}
        />
        <DetailItem
          label="Total de la venta"
          value={<MoneyAmount amount={sale.total} className={AMOUNT_CLASS_NAME} />}
        />
        <DetailItem
          label="Pagado"
          value={
            <MoneyAmount
              amount={getSaleRegisteredPaymentsAmount(sale.payments)}
              tone="positive"
              className={AMOUNT_CLASS_NAME}
            />
          }
        />
        <DetailItem
          label="Saldo pendiente"
          value={
            <MoneyAmount
              amount={sale.pendingBalance}
              tone="negative"
              className={AMOUNT_CLASS_NAME}
            />
          }
        />
      </dl>
    </section>
  );
}

export { RegisterPaymentBalanceSection };
