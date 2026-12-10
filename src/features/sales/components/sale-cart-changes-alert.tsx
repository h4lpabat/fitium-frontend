import { RefreshCw, TriangleAlert } from "lucide-react";
import { useId } from "react";

import { Button } from "@/shared/ui/atoms/button";
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui/organisms/alert";

import { describeSaleCartChange, type SaleCartChange } from "../utils/sale-cart-review";

type SaleCartChangesAlertProps = {
  changes: readonly SaleCartChange[];
  onUpdateCart: () => void;
};

/**
 * Differences between the cart and the server since it was built. Charging
 * stays blocked until the cashier updates the cart (and so has seen them).
 */
function SaleCartChangesAlert({ changes, onUpdateCart }: SaleCartChangesAlertProps) {
  const titleId = useId();

  if (changes.length === 0) {
    return null;
  }

  return (
    <Alert variant="warning" role="alert" aria-labelledby={titleId}>
      <TriangleAlert aria-hidden="true" />
      <AlertTitle id={titleId}>Algunos productos cambiaron desde que armaste el carrito</AlertTitle>
      <AlertDescription className="space-y-3">
        <ul className="list-disc space-y-1 pl-4">
          {changes.map((change) => (
            <li key={`${change.kind}-${change.entryId}`}>{describeSaleCartChange(change)}</li>
          ))}
        </ul>
        <p>Actualiza el carrito para cobrar con los precios y el stock actuales.</p>
        <Button type="button" size="sm" variant="outline" onClick={onUpdateCart}>
          <RefreshCw aria-hidden="true" />
          Actualizar el carrito
        </Button>
      </AlertDescription>
    </Alert>
  );
}

export { SaleCartChangesAlert };
