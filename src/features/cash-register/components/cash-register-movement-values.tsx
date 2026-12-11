import type { CashRegisterMovement } from "@/features/cash-register/types/cash-register.type";
import { getCashRegisterMovementKindLabel } from "@/features/cash-register/utils/cash-register-movements";
import { Badge } from "@/shared/ui/atoms/badge";
import { MoneyAmount } from "@/shared/ui/atoms/money-amount";

type CashRegisterMovementValueProps = {
  movement: CashRegisterMovement;
};

/** Kind badge; a movement of a cancelled sale also says it does not count. */
function CashRegisterMovementKindCell({
  movement,
}: CashRegisterMovementValueProps) {
  const label = getCashRegisterMovementKindLabel(movement.kind);
  const kindVariant =
    movement.kind === "CASH_SALE"
      ? "success"
      : movement.kind === "NO_PAYMENT_SALE"
        ? "warning"
        : "info";

  return (
    <span className="flex flex-wrap items-center gap-1">
      <Badge variant={movement.isExcludedFromTotals ? "muted" : kindVariant}>
        {label}
      </Badge>
      {movement.isExcludedFromTotals ? (
        <Badge variant="destructive">Venta anulada · no suma</Badge>
      ) : null}
    </span>
  );
}

/** Amount of the movement; struck through when it does not count. */
function CashRegisterMovementAmount({
  movement,
}: CashRegisterMovementValueProps) {
  if (movement.isExcludedFromTotals) {
    return (
      <MoneyAmount
        amount={movement.amount}
        className="text-muted-foreground line-through"
      />
    );
  }

  return (
    <MoneyAmount
      amount={movement.amount}
      tone={movement.amount > 0 ? "positive" : "neutral"}
      className="font-medium"
    />
  );
}

export { CashRegisterMovementAmount, CashRegisterMovementKindCell };
