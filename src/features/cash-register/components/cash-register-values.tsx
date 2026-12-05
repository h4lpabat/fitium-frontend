import { Badge } from "@/components/ui";
import { MoneyAmount } from "@/components/values/money-amount";
import type { CashRegisterStatus } from "@/features/cash-register/types/cash-register.type";

function CashRegisterStatusBadge({
  status,
}: {
  status?: CashRegisterStatus;
}) {
  if (status === "OPEN") {
    return <Badge variant="success">Abierta</Badge>;
  }

  if (status === "CLOSED") {
    return <Badge variant="muted">Cerrada</Badge>;
  }

  return <Badge variant="outline">Sin estado</Badge>;
}

function CashRegisterAmount({
  amount,
  className,
}: {
  amount?: number | null;
  className?: string;
}) {
  return <MoneyAmount amount={amount} className={className} />;
}

function CashRegisterDifference({
  difference,
  emptyLabel = "—",
}: {
  difference: number | null;
  emptyLabel?: string;
}) {
  return (
    <MoneyAmount
      amount={difference}
      signed
      emptyLabel={emptyLabel}
      tone={
        difference === 0
          ? "positive"
          : difference !== null && difference > 0
            ? "info"
            : "negative"
      }
      className="font-medium"
    />
  );
}

export {
  CashRegisterAmount,
  CashRegisterDifference,
  CashRegisterStatusBadge,
};
