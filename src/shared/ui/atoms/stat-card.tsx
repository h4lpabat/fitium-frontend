import * as React from "react"
import type { LucideIcon } from "lucide-react"

import { cn } from "@/shared/utils/utils"

type StatCardProps = {
  label: string
  value: React.ReactNode
  hint?: React.ReactNode
  icon: LucideIcon
  className?: string
}

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  className,
}: StatCardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl bg-card p-5 shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]",
        className
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="text-2xl font-semibold tracking-tight tabular-nums">
            {value}
          </p>
        </div>

        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-accent text-accent-foreground shadow-xs ring-1 ring-black/[0.03] dark:ring-white/[0.05]">
          <Icon className="size-5" />
        </span>
      </div>

      {hint ? (
        <div className="mt-3 text-xs text-muted-foreground">{hint}</div>
      ) : null}
    </div>
  )
}

export { StatCard, type StatCardProps }
