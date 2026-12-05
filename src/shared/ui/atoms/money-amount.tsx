import { formatCurrency, formatSignedCurrency } from "@/shared/utils/format";
import { cn } from "@/shared/utils/utils";

type MoneyTone = "neutral" | "positive" | "info" | "negative";

const toneClasses: Record<MoneyTone, string | undefined> = {
  neutral: undefined,
  positive: "text-success",
  info: "text-info",
  negative: "text-destructive",
};

type MoneyAmountProps = {
  amount?: number | null;
  /** Color semántico (UI_RULES 4.2). El texto del importe siempre se muestra. */
  tone?: MoneyTone;
  /** Muestra el signo explícito con formatSignedCurrency. */
  signed?: boolean;
  emptyLabel?: string;
  className?: string;
};

function MoneyAmount({
  amount,
  tone = "neutral",
  signed = false,
  emptyLabel = "—",
  className,
}: MoneyAmountProps) {
  if (amount == null || !Number.isFinite(amount)) {
    return <span className="text-muted-foreground">{emptyLabel}</span>;
  }

  return (
    <span className={cn("tabular-nums", toneClasses[tone], className)}>
      {signed ? formatSignedCurrency(amount) : formatCurrency(amount)}
    </span>
  );
}

export { MoneyAmount };
export type { MoneyAmountProps, MoneyTone };
