import { Badge } from "@/components/ui";
import { formatCurrency, formatSignedCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { CashRegisterStatus } from "@/types/cash-register.type";

function CashRegisterStatusBadge({
  status,
}: {
  status?: CashRegisterStatus;
}) {
  if (status === "OPEN") {
    return <Badge variant="success">Abierta</Badge>;
  }

  if (status === "CLOSED") {
    return (
      <Badge
        variant="outline"
        className="border-transparent bg-muted text-muted-foreground"
      >
        Cerrada
      </Badge>
    );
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
  if (amount == null || !Number.isFinite(amount)) {
    return <span className="text-muted-foreground">—</span>;
  }

  return (
    <span className={cn("tabular-nums", className)}>
      {formatCurrency(amount)}
    </span>
  );
}

function CashRegisterDifference({
  difference,
  emptyLabel = "—",
}: {
  difference: number | null;
  emptyLabel?: string;
}) {
  if (difference === null) {
    return <span className="text-muted-foreground">{emptyLabel}</span>;
  }

  return (
    <span
      className={cn(
        "font-medium tabular-nums",
        difference === 0
          ? "text-success"
          : difference > 0
            ? "text-info"
            : "text-destructive",
      )}
    >
      {formatSignedCurrency(difference)}
    </span>
  );
}

export {
  CashRegisterAmount,
  CashRegisterDifference,
  CashRegisterStatusBadge,
};
