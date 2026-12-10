import { CreditCard, ShoppingCart, X } from "lucide-react";

import { Badge } from "@/shared/ui/atoms/badge";
import { Button } from "@/shared/ui/atoms/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/shared/ui/atoms/card";
import { MoneyAmount } from "@/shared/ui/atoms/money-amount";
import { EmptyState } from "@/shared/ui/molecules/state-view";

import type { SaleCartController } from "../hooks/use-sale-cart";
import { SaleCartLine } from "./sale-cart-line";

const SALE_CART_HEADING_ID = "sale-cart-heading";

type SaleCartPanelProps = {
  cart: SaleCartController;
  onCancelSale: () => void;
  onCharge: () => void;
};

/** Cart with quantities, the reference total and the final actions. */
function SaleCartPanel({ cart, onCancelSale, onCharge }: SaleCartPanelProps) {
  const unitLabel = cart.unitCount === 1 ? "unidad" : "unidades";

  return (
    <section aria-labelledby={SALE_CART_HEADING_ID}>
      <Card>
        <CardHeader>
          <CardTitle as="h2" id={SALE_CART_HEADING_ID}>
            Carrito
          </CardTitle>
          <CardDescription>Revisa las cantidades antes de cobrar.</CardDescription>
          <CardAction>
            <Badge variant={cart.isEmpty ? "muted" : "success"}>
              {cart.unitCount} {unitLabel}
            </Badge>
          </CardAction>
        </CardHeader>

        <CardContent>
          {cart.isEmpty ? (
            <EmptyState
              compact
              icon={ShoppingCart}
              title="El carrito está vacío"
              description="Agrega productos o un plan del catálogo para empezar la venta."
              className="bg-muted/30 shadow-none ring-0"
            />
          ) : (
            <ul aria-label="Productos en el carrito" className="space-y-3">
              {cart.lines.map((line) => (
                <SaleCartLine key={line.entry.id} line={line} cart={cart} />
              ))}
            </ul>
          )}
        </CardContent>

        <CardFooter className="flex-col items-stretch gap-4">
          {cart.planLine ? (
            <p className="rounded-xl bg-info/10 px-3 py-2 text-xs leading-relaxed text-info">
              La membresía se crea al confirmar el cobro, para el cliente que elijas.
            </p>
          ) : null}

          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-sm font-medium">Total</p>
              <p className="text-xs text-muted-foreground">
                Al cobrar se confirman los precios actuales.
              </p>
            </div>
            <MoneyAmount amount={cart.total} className="text-2xl font-semibold tracking-tight" />
          </div>

          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <Button type="button" variant="outline" onClick={onCancelSale}>
              <X aria-hidden="true" />
              Cancelar venta
            </Button>
            <Button type="button" onClick={onCharge} disabled={cart.isEmpty}>
              <CreditCard aria-hidden="true" />
              Cobrar
            </Button>
          </div>
        </CardFooter>
      </Card>
    </section>
  );
}

export { SaleCartPanel };
