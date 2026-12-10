import type { SaleDetailOutput } from "../api/sale-response";
import { useSaleCancellationAvailability } from "../hooks/use-sale-cancellation-availability";
import { SaleCancelAction } from "./sale-cancel-action";
import { SaleRegisterPaymentAction } from "./sale-register-payment-action";

type SaleDetailHeaderActionsProps = {
  sale: SaleDetailOutput;
};

/**
 * Header actions of the sale detail. Both read the same open-register query;
 * when its check fails only one «Comprobar de nuevo» is shown.
 */
function SaleDetailHeaderActions({ sale }: SaleDetailHeaderActionsProps) {
  const { availability: cancellationAvailability } =
    useSaleCancellationAvailability(sale);

  return (
    <>
      <SaleRegisterPaymentAction
        sale={sale}
        hasRegisterCheckRetryNearby={cancellationAvailability === "check-failed"}
      />
      <SaleCancelAction sale={sale} />
    </>
  );
}

export { SaleDetailHeaderActions };
