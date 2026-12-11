import { RefreshCw, TriangleAlert } from "lucide-react";

import { Button } from "@/shared/ui/atoms/button";
import { MoneyAmount } from "@/shared/ui/atoms/money-amount";
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui/organisms/alert";

type CashRegisterMovementsMismatchNoticeProps = {
  movementsTotal: number;
  summaryTotal: number;
  onReload: () => void;
  isReloading: boolean;
};

/**
 * The listed movements do not add up to the backend summary (e.g. a payment
 * arrived between the requests). The totals above are the summary's.
 */
function CashRegisterMovementsMismatchNotice({
  movementsTotal,
  summaryTotal,
  onReload,
  isReloading,
}: CashRegisterMovementsMismatchNoticeProps) {
  return (
    <Alert variant="warning" role="alert">
      <TriangleAlert aria-hidden="true" />
      <AlertTitle>Los movimientos no cuadran con el resumen de la caja</AlertTitle>
      <AlertDescription className="space-y-3">
        <p>
          {movementsTotal === summaryTotal ? (
            "Los movimientos no coinciden por método de pago con la caja. "
          ) : (
            <>
              Los movimientos suman <MoneyAmount amount={movementsTotal} /> y
              la caja registra <MoneyAmount amount={summaryTotal} />.{" "}
            </>
          )}
          Los totales mostrados son los de la caja; vuelve a cargar para
          actualizar la lista.
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onReload}
          disabled={isReloading}
        >
          <RefreshCw aria-hidden="true" className={isReloading ? "animate-spin" : undefined} />
          {isReloading ? "Cargando…" : "Volver a cargar"}
        </Button>
      </AlertDescription>
    </Alert>
  );
}

export { CashRegisterMovementsMismatchNotice };
