import { CreditCard, Package, Plus } from "lucide-react";

import { Badge } from "@/shared/ui/atoms/badge";
import { Button } from "@/shared/ui/atoms/button";
import { MoneyAmount } from "@/shared/ui/atoms/money-amount";
import { formatDisplayName } from "@/shared/utils/display-text";
import { cn } from "@/shared/utils/utils";

import type { SaleCatalogEntry } from "../types/sale-cart";
import { SOLD_OUT_REASON } from "../utils/sale-catalog";

type SaleCatalogCardProps = {
  entry: SaleCatalogEntry;
  /** Why it cannot be added now (`null` when it can). */
  unavailableReason: string | null;
  onAddEntry: (entry: SaleCatalogEntry) => void;
};

/** Short visible text of the disabled button; the full reason is in its name. */
function getShortUnavailableLabel(entry: SaleCatalogEntry, reason: string): string {
  if (reason === SOLD_OUT_REASON) return SOLD_OUT_REASON;
  return entry.kind === "plan" ? "Ya hay un plan" : "En el carrito";
}

function SaleCatalogCard({ entry, unavailableReason, onAddEntry }: SaleCatalogCardProps) {
  const EntryIcon = entry.kind === "plan" ? CreditCard : Package;
  const isSoldOut = unavailableReason === SOLD_OUT_REASON;
  const displayName = formatDisplayName(entry.name);

  return (
    <article
      className={cn(
        "flex h-full items-center gap-3 rounded-2xl bg-card p-4 sm:flex-col sm:items-stretch sm:gap-4 shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]",
        isSoldOut && "opacity-70",
      )}
    >
      <div className="flex items-start justify-between gap-2 max-sm:hidden">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground">
          <EntryIcon className="size-4" aria-hidden="true" />
        </span>
        <Badge
          variant="secondary"
          className="h-auto min-w-0 shrink text-right wrap-anywhere whitespace-normal"
        >
          {formatDisplayName(entry.categoryName)}
        </Badge>
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        <h3 className="font-medium wrap-anywhere sm:truncate" title={displayName}>
          {displayName}
        </h3>
        <p className={cn("text-xs", isSoldOut ? "text-destructive" : "text-muted-foreground")}>
          {entry.detail}
          <span className="sm:hidden"> · {formatDisplayName(entry.categoryName)}</span>
        </p>
      </div>

      <div className="flex shrink-0 flex-col items-end gap-2 sm:flex-row sm:justify-between sm:gap-3">
        <div className="min-w-0 space-y-1">
          <p className="text-xs text-muted-foreground max-sm:sr-only">{entry.kind === "plan" ? "Plan" : "Precio"}</p>
          <MoneyAmount amount={entry.price} className="block text-base font-semibold" />
        </div>

        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={() => onAddEntry(entry)}
          disabled={unavailableReason !== null}
          // The name always contains the visible text (WCAG 2.5.3) and, when
          // disabled, says why.
          aria-label={
            unavailableReason === null
              ? `Agregar ${displayName}`
              : `${displayName}: ${unavailableReason}`
          }
        >
          <Plus aria-hidden="true" />
          {unavailableReason === null
            ? "Agregar"
            : getShortUnavailableLabel(entry, unavailableReason)}
        </Button>
      </div>
    </article>
  );
}

export { SaleCatalogCard };
