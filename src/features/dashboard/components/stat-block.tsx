import type { ReactNode } from "react";

import { cn } from "@/shared/utils/utils";

type StatBlockProps = {
  label: string;
  value: ReactNode;
  hint?: string;
  toneClass?: string;
};

/** One figure inside a card: a `dt`/`dd` pair (render inside a `dl`). */
function StatBlock({ label, value, hint, toneClass }: StatBlockProps) {
  return (
    <div className="rounded-xl bg-muted/40 p-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn("mt-1 text-lg font-semibold tracking-tight tabular-nums", toneClass)}>
        {value}
      </dd>
      {hint ? <dd className="mt-1 text-xs leading-snug text-muted-foreground">{hint}</dd> : null}
    </div>
  );
}

export { StatBlock };
