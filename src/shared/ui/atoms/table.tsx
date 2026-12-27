import * as React from "react"

import { cn } from "@/shared/utils/utils"

/** Place of a cell when its row is shown as a card (below `lg`). */
type TableCardSlot = "title" | "highlight" | "detail" | "actions"

const cardSlotClassNames: Record<TableCardSlot, string> = {
  title: "max-lg:order-1 max-lg:self-center",
  highlight: "max-lg:order-2 max-lg:self-center max-lg:text-right",
  detail:
    "max-lg:order-3 max-lg:col-span-2 max-lg:flex max-lg:items-center max-lg:justify-between max-lg:gap-4 max-lg:text-right max-lg:before:shrink-0 max-lg:before:font-normal max-lg:before:text-muted-foreground max-lg:before:content-[attr(data-card-label)]",
  actions: "max-lg:order-4 max-lg:col-span-2 max-lg:-mb-2 max-lg:text-right",
}

/**
 * Table that turns each row into a card below `lg`, so that nobody has to
 * scroll sideways. The header row is hidden there: every cell carries its own
 * `cardLabel`. The roles are explicit because changing `display` makes some
 * browsers drop the native table semantics.
 */
function Table({
  className,
  containerClassName,
  ...props
}: React.ComponentProps<"table"> & { containerClassName?: string }) {
  return (
    <div
      data-slot="table-container"
      className={cn(
        "relative w-full overflow-x-auto rounded-2xl bg-card shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]",
        containerClassName
      )}
    >
      <table
        role="table"
        data-slot="table"
        className={cn(
          "w-full caption-bottom text-sm tabular-nums max-lg:block",
          className
        )}
        {...props}
      />
    </div>
  )
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return (
    <thead
      role="rowgroup"
      data-slot="table-header"
      className={cn("bg-muted/40 max-lg:hidden [&_tr]:border-0", className)}
      {...props}
    />
  )
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return (
    <tbody
      role="rowgroup"
      data-slot="table-body"
      className={cn(
        "max-lg:grid max-lg:gap-3 max-lg:p-4 sm:max-lg:grid-cols-2 [&_tr:last-child]:border-0",
        className
      )}
      {...props}
    />
  )
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn(
        "bg-muted/30 font-medium [&>tr]:border-0 [&>tr]:last:border-b-0",
        className
      )}
      {...props}
    />
  )
}

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr
      role="row"
      data-slot="table-row"
      className={cn(
        "relative border-0 transition-colors max-lg:grid max-lg:grid-cols-[minmax(0,1fr)_auto] max-lg:content-start max-lg:gap-x-3 max-lg:gap-y-2 max-lg:rounded-xl max-lg:bg-muted/30 max-lg:p-4 max-lg:ring-1 max-lg:ring-border hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted/60",
        className
      )}
      {...props}
    />
  )
}

function TableHead({ className, ...props }: React.ComponentProps<"th">) {
  return (
    <th
      role="columnheader"
      data-slot="table-head"
      className={cn(
        "h-11 px-4 text-left align-middle text-sm font-medium whitespace-nowrap text-muted-foreground [&:has([role=checkbox])]:pr-0",
        className
      )}
      {...props}
    />
  )
}

function TableCell({
  className,
  cardSlot = "detail",
  cardLabel,
  ...props
}: React.ComponentProps<"td"> & {
  cardSlot?: TableCardSlot
  /** Column name shown next to the value in the card. */
  cardLabel?: string
}) {
  return (
    <td
      role="cell"
      data-slot="table-cell"
      data-card-slot={cardSlot}
      data-card-label={cardLabel}
      className={cn(
        "align-middle max-lg:min-w-0 max-lg:wrap-anywhere lg:px-4 lg:py-3 xl:whitespace-nowrap [&:has([role=checkbox])]:pr-0",
        cardSlotClassNames[cardSlot],
        className
      )}
      {...props}
    />
  )
}

function TableCaption({
  className,
  ...props
}: React.ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={cn("mt-4 text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
  type TableCardSlot,
}
