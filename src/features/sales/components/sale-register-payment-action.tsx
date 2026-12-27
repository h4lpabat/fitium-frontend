import { HandCoins } from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/shared/ui/atoms/button";
import { Skeleton } from "@/shared/ui/atoms/skeleton";
import { RetryButton } from "@/shared/ui/molecules/retry-button";

import type { SaleDetailOutput } from "../api/sale-response";
import { useSalePaymentAvailability } from "../hooks/use-sale-payment-availability";
import { useIsPaymentInProgress } from "../hooks/use-uncertain-payment-reconciliation";
import { getRegisterPaymentPath } from "../utils/sale-payment";

type SaleRegisterPaymentActionProps = {
  sale: Pick<SaleDetailOutput, "id" | "paymentType" | "status" | "pendingBalance">;
  /**
   * `true` when another header action already shows the failed register
   * check with its retry (same query): then this one does not repeat it.
   */
  hasRegisterCheckRetryNearby: boolean;
};

/**
 * Main action of the detail of a sale that still owes money: a link to the
 * payment screen while a register is open; without one, how to open it.
 */
function SaleRegisterPaymentAction({
  sale,
  hasRegisterCheckRetryNearby,
}: SaleRegisterPaymentActionProps) {
  const { availability, checkAgain, isCheckingAgain } =
    useSalePaymentAvailability(sale);
  const isPaymentInProgress = useIsPaymentInProgress(sale.id);

  if (isPaymentInProgress) {
    // Never a second payment while the first one's outcome is unknown.
    return (
      <div className="flex flex-wrap items-center gap-2">
        <p role="status" className="text-sm text-muted-foreground">
          Registrando un abono…
        </p>
        <Button asChild variant="outline" size="sm">
          <Link to={getRegisterPaymentPath(sale.id)}>Ver el abono</Link>
        </Button>
      </div>
    );
  }

  switch (availability) {
    case "allowed":
      return (
        <Button asChild>
          <Link to={getRegisterPaymentPath(sale.id)}>
            <HandCoins aria-hidden="true" />
            Registrar abono
          </Link>
        </Button>
      );
    case "no-open-register":
      return (
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm text-muted-foreground">
            Para registrar un abono, primero abre la caja.
          </p>
          <Button asChild variant="outline" size="sm">
            <Link to="/abrir">Abrir caja</Link>
          </Button>
        </div>
      );
    case "checking":
      // Same box as the «Registrar abono» button: the header does not jump.
      return (
        <div
          role="status"
          aria-label="Comprobando si se puede registrar un abono"
          className="flex"
        >
          <Skeleton
            aria-hidden="true"
            className="h-10 w-full rounded-xl sm:w-40 pointer-coarse:h-11"
          />
        </div>
      );
    case "check-failed":
      return hasRegisterCheckRetryNearby ? null : (
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm text-muted-foreground">
            No pudimos comprobar si se puede registrar un abono.
          </p>
          <RetryButton
            variant="outline"
            size="sm"
            onRetry={checkAgain}
            isRetrying={isCheckingAgain}
            loadingMessage="Comprobando la caja…"
          >
            Comprobar de nuevo
          </RetryButton>
        </div>
      );
    case "not-installments":
    case "cancelled":
    case "paid":
      return null;
  }
}

export { SaleRegisterPaymentAction };
