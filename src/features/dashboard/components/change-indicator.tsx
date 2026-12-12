import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

import { cn } from "@/shared/utils/utils";

import { formatPercentChange } from "../utils/dashboard-format";

type ChangeIndicatorProps = {
  /** Percentage change from the backend; `null` when the previous value was 0. */
  value: number | null;
  previousValue: number;
  /** What to say when the previous period was 0 (e.g. «Sin ventas en el periodo anterior…»). */
  zeroPreviousMessage: string;
  className?: string;
};

/** Change against the previous period: sign, arrow and color say the same thing. */
function ChangeIndicator({ value, previousValue, zeroPreviousMessage, className }: ChangeIndicatorProps) {
  if (value === null) {
    return (
      <span className={cn("inline-flex items-center gap-1", className)}>
        {previousValue === 0 ? zeroPreviousMessage : "Sin datos del periodo anterior"}
      </span>
    );
  }

  const DirectionIcon = value > 0 ? ArrowUpRight : value < 0 ? ArrowDownRight : Minus;
  const toneClass =
    value > 0 ? "text-success" : value < 0 ? "text-destructive" : "text-muted-foreground";

  return (
    <span className={cn("inline-flex flex-wrap items-center gap-x-1", className)}>
      <span className={cn("inline-flex items-center gap-0.5 font-medium", toneClass)}>
        <DirectionIcon className="size-3.5" aria-hidden="true" />
        {formatPercentChange(value)}
      </span>
      <span>vs. periodo anterior</span>
    </span>
  );
}

export { ChangeIndicator };
