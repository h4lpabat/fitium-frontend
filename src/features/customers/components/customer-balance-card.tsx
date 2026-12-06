import { Wallet } from "lucide-react";

import { Badge, MoneyAmount } from "@/shared/ui";

type CustomerBalanceCardProps = {
  balance: number;
};

/** Saldo pendiente total del cliente. */
function CustomerBalanceCard({ balance }: CustomerBalanceCardProps) {
  const hasBalance = balance > 0;

  return (
    <section aria-labelledby="customer-balance-heading" className="space-y-3">
      <div>
        <h2
          id="customer-balance-heading"
          className="text-lg font-semibold tracking-tight"
        >
          Saldo pendiente
        </h2>
        <p className="text-sm text-muted-foreground">
          Importe total pendiente de cobro.
        </p>
      </div>

      <div className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <MoneyAmount
              amount={balance}
              tone={hasBalance ? "negative" : "positive"}
              className="block text-3xl font-semibold tracking-tight"
            />
            <p className="text-sm text-muted-foreground">
              {hasBalance
                ? "Cantidad pendiente de cobro en las ventas del cliente."
                : "El cliente no tiene saldos pendientes."}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Badge variant={hasBalance ? "warning" : "success"}>
              {hasBalance ? "Por cobrar" : "Al día"}
            </Badge>
            <span className="grid size-10 place-items-center rounded-2xl bg-accent text-accent-foreground shadow-xs ring-1 ring-black/[0.03] dark:ring-white/[0.05]">
              <Wallet className="size-5" aria-hidden="true" />
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

export { CustomerBalanceCard };
