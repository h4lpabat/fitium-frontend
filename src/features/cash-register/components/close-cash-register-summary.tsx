import type { LucideIcon } from "lucide-react";
import { Receipt, TrendingUp, Wallet } from "lucide-react";
import type { ReactNode } from "react";

import { MoneyAmount } from "@/components/values/money-amount";

type CloseCashRegisterSummaryProps = {
  initialAmount: number;
  cashMovement: number | null;
  expectedAmount: number | null;
};

function SummaryFigure({
  icon: Icon,
  label,
  children,
}: {
  icon: LucideIcon;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1">
      <span className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
        <Icon className="size-3.5" aria-hidden="true" />
        {label}
      </span>
      <p className="text-lg font-semibold">{children}</p>
    </div>
  );
}

function getCashMovementTone(cashMovement: number | null) {
  if (cashMovement === null || cashMovement === 0) {
    return "neutral";
  }
  return cashMovement > 0 ? "positive" : "negative";
}

/** System totals for the shift: initial amount, cash movements and expected amount. */
function CloseCashRegisterSummary({
  initialAmount,
  cashMovement,
  expectedAmount,
}: CloseCashRegisterSummaryProps) {
  return (
    <div className="grid grid-cols-1 gap-4 rounded-2xl bg-muted/30 p-4 sm:grid-cols-3">
      <SummaryFigure icon={Wallet} label="Monto inicial">
        <MoneyAmount amount={initialAmount} />
      </SummaryFigure>

      <SummaryFigure icon={TrendingUp} label="Movimientos en efectivo">
        <MoneyAmount
          amount={cashMovement}
          signed
          emptyLabel="No disponible"
          tone={getCashMovementTone(cashMovement)}
        />
      </SummaryFigure>

      <SummaryFigure icon={Receipt} label="Monto esperado">
        <MoneyAmount amount={expectedAmount} emptyLabel="No disponible" />
      </SummaryFigure>
    </div>
  );
}

export { CloseCashRegisterSummary };
