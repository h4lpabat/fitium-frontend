import type { ReactNode } from "react";

import { cn } from "@/shared/utils/utils";

type StatBlockProps = {
  label: string;
  value: ReactNode;
  hint?: string;
  toneClass?: string;
};

/**
 * One figure inside a card: a `dt`/`dd` pair (render inside a `dl`). On phones
 * the label and the value share a line while they fit.
 */
function StatBlock({ label, value, hint, toneClass }: StatBlockProps) {
  return (
    <div className="rounded-xl bg-muted/40 p-3 max-sm:flex max-sm:flex-wrap max-sm:items-baseline max-sm:justify-between max-sm:gap-x-3">
      <dt className="text-xs text-muted-foreground max-sm:text-sm">{label}</dt>
      <dd className={cn("text-lg font-semibold tracking-tight tabular-nums sm:mt-1", toneClass)}>
        {value}
      </dd>
      {hint ? <dd className="mt-1 text-xs leading-snug text-muted-foreground max-sm:w-full">{hint}</dd> : null}
    </div>
  );
}

export { StatBlock };
