import { CreditCard, Minus, Plus, X } from "lucide-react";

import { Badge } from "@/shared/ui/atoms/badge";
import { Button } from "@/shared/ui/atoms/button";
import { MoneyAmount } from "@/shared/ui/atoms/money-amount";
import { formatDisplayName } from "@/shared/utils/display-text";
import { formatCurrency } from "@/shared/utils/format";

import type { SaleCartController } from "../hooks/use-sale-cart";
import type { SaleCartLine as SaleCartLineValue } from "../types/sale-cart";
import { getSaleEntryMaxQuantity } from "../utils/sale-catalog";

type SaleCartLineProps = {
  line: SaleCartLineValue;
  cart: SaleCartController;
};

/** One cart line: name, unit price, quantity stepper (products) and subtotal. */
function SaleCartLine({ line, cart }: SaleCartLineProps) {
  const { entry, quantity } = line;
  const isPlan = entry.kind === "plan";
  const displayName = formatDisplayName(entry.name);

  return (
    <li className="rounded-2xl bg-muted/30 p-3 ring-1 ring-black/[0.02] dark:ring-white/[0.03]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-sm font-medium" title={displayName}>
              {displayName}
            </p>
            {isPlan ? <Badge variant="info">Membresía</Badge> : null}
          </div>
          <p className="text-xs text-muted-foreground tabular-nums">
            {formatCurrency(entry.price)} c/u
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => cart.removeEntry(entry.id)}
          aria-label={`Quitar ${displayName} del carrito`}
        >
          <X aria-hidden="true" />
        </Button>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        {isPlan ? (
          <span className="inline-flex items-center gap-2 rounded-full bg-card px-3 py-1 text-xs font-medium text-muted-foreground ring-1 ring-border">
            <CreditCard className="size-4" aria-hidden="true" />1 membresía
          </span>
        ) : (
          <div className="inline-flex items-center rounded-full bg-card p-1 ring-1 ring-border">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => cart.decreaseQuantity(entry.id)}
              disabled={quantity <= 1}
              aria-label={`Quitar una unidad de ${displayName}`}
            >
              <Minus aria-hidden="true" />
            </Button>
            <span className="min-w-8 text-center text-sm font-semibold tabular-nums">
              x{quantity}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => cart.increaseQuantity(entry.id)}
              disabled={quantity >= getSaleEntryMaxQuantity(entry)}
              aria-label={`Agregar una unidad de ${displayName}`}
            >
              <Plus aria-hidden="true" />
            </Button>
          </div>
        )}
        <MoneyAmount amount={entry.price * quantity} className="text-sm font-semibold" />
      </div>
    </li>
  );
}

export { SaleCartLine };
