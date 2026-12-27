import { Ban } from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/shared/ui/atoms/button";
import { Skeleton } from "@/shared/ui/atoms/skeleton";
import { RetryButton } from "@/shared/ui/molecules/retry-button";

import type { SaleDetailOutput } from "../api/sale-response";
import { useSaleCancellationAvailability } from "../hooks/use-sale-cancellation-availability";

type SaleCancelActionProps = {
  sale: Pick<SaleDetailOutput, "id" | "status" | "cashRegisterId">;
};

/**
 * Detail header action. Destructive but never the main action: an outline
 * link to the cancel screen, shown only when the backend would accept it
 * (sale not cancelled and its register still open); otherwise, why not.
 */
function SaleCancelAction({ sale }: SaleCancelActionProps) {
  const { availability, checkAgain, isCheckingAgain } =
    useSaleCancellationAvailability(sale);

  switch (availability) {
    case "allowed":
      return (
        <Button
          asChild
          variant="outline"
          className="text-destructive hover:text-destructive"
        >
          <Link to={`/ventas/${encodeURIComponent(sale.id)}/anular`}>
            <Ban aria-hidden="true" />
            Anular venta
          </Link>
        </Button>
      );
    case "register-closed":
      return (
        <p className="max-w-xs text-sm text-muted-foreground">
          Ya no se puede anular: la caja en la que se registró se cerró.
        </p>
      );
    case "check-failed":
      return (
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm text-muted-foreground">
            No pudimos comprobar si se puede anular.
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
    case "checking":
      // Same box as the «Anular venta» button: the header does not jump.
      return (
        <div
          role="status"
          aria-label="Comprobando si se puede anular la venta"
          className="flex"
        >
          <Skeleton
            aria-hidden="true"
            className="h-10 w-full rounded-xl sm:w-36 pointer-coarse:h-11"
          />
        </div>
      );
    case "already-cancelled":
      return null;
  }
}

export { SaleCancelAction };
