import type { SaleDetailOutput } from "../api/sale-response";
import { useFocusStateAfterFormReplaced } from "../hooks/use-focus-state-after-form-replaced";
import { useSaleCancellationAvailability } from "../hooks/use-sale-cancellation-availability";
import type { SaleCancellationAvailability } from "../utils/sale-cancellation";
import { CancelSaleConsequences } from "./cancel-sale-consequences";
import { CancelSaleForm } from "./cancel-sale-form";
import { CancelSaleLoadingSkeleton } from "./cancel-sale-loading-skeleton";
import {
  RegisterCheckFailedState,
  SaleAlreadyCancelledState,
  SaleRegisterClosedState,
} from "./cancel-sale-unavailable-state";

type CancelSaleContentProps = {
  sale: SaleDetailOutput;
};

type CancelSaleStateProps = CancelSaleContentProps & {
  availability: SaleCancellationAvailability;
  checkAgain: () => Promise<unknown>;
  isCheckingAgain: boolean;
};

function CancelSaleState({
  sale,
  availability,
  checkAgain,
  isCheckingAgain,
}: CancelSaleStateProps) {
  switch (availability) {
    case "already-cancelled":
      return <SaleAlreadyCancelledState saleId={sale.id} />;
    case "register-closed":
      return <SaleRegisterClosedState saleId={sale.id} />;
    case "check-failed":
      return (
        <RegisterCheckFailedState
          saleId={sale.id}
          onRetry={checkAgain}
          isRetrying={isCheckingAgain}
        />
      );
    case "checking":
      return <CancelSaleLoadingSkeleton label="Comprobando la caja de la venta" />;
    case "allowed":
      return (
        <div className="mx-auto w-full max-w-3xl space-y-6">
          <CancelSaleConsequences sale={sale} />
          <CancelSaleForm saleId={sale.id} />
        </div>
      );
  }
}

/**
 * Loaded sale: the form only when the backend would accept the cancellation.
 * If a refusal reloads the sale and the form goes away, focus follows.
 */
function CancelSaleContent({ sale }: CancelSaleContentProps) {
  const { availability, checkAgain, isCheckingAgain } =
    useSaleCancellationAvailability(sale);
  const stateContainerRef = useFocusStateAfterFormReplaced(availability);

  return (
    <div ref={stateContainerRef}>
      <CancelSaleState
        sale={sale}
        availability={availability}
        checkAgain={checkAgain}
        isCheckingAgain={isCheckingAgain}
      />
    </div>
  );
}

export { CancelSaleContent };
