import type { SaleDetailOutput } from "../api/sale-response";
import { useFocusStateAfterFormReplaced } from "../hooks/use-focus-state-after-form-replaced";
import { useSalePaymentAvailability } from "../hooks/use-sale-payment-availability";
import type { SalePaymentAvailability } from "../utils/sale-payment";
import { PaymentHistorySection } from "./payment-history-section";
import { RegisterPaymentBalanceSection } from "./register-payment-balance-section";
import { RegisterPaymentForm } from "./register-payment-form";
import { RegisterPaymentLoadingSkeleton } from "./register-payment-loading-skeleton";
import {
  NoOpenRegisterState,
  PaymentRegisterCheckFailedState,
  SaleCancelledForPaymentState,
  SaleNotInstallmentsState,
  SalePaidState,
} from "./register-payment-unavailable-state";

type RegisterPaymentContentProps = {
  sale: SaleDetailOutput;
};

type RegisterPaymentStateProps = RegisterPaymentContentProps & {
  availability: SalePaymentAvailability;
  checkAgain: () => Promise<unknown>;
  isCheckingAgain: boolean;
};

function RegisterPaymentState({
  sale,
  availability,
  checkAgain,
  isCheckingAgain,
}: RegisterPaymentStateProps) {
  switch (availability) {
    case "not-installments":
      return <SaleNotInstallmentsState saleId={sale.id} />;
    case "cancelled":
      return <SaleCancelledForPaymentState saleId={sale.id} />;
    case "paid":
      return <SalePaidState saleId={sale.id} />;
    case "no-open-register":
      return <NoOpenRegisterState saleId={sale.id} />;
    case "check-failed":
      return (
        <PaymentRegisterCheckFailedState
          saleId={sale.id}
          onRetry={checkAgain}
          isRetrying={isCheckingAgain}
        />
      );
    case "checking":
      return <RegisterPaymentLoadingSkeleton label="Comprobando la caja abierta" />;
    case "allowed":
      return (
        <div className="mx-auto w-full max-w-3xl space-y-6">
          <RegisterPaymentBalanceSection sale={sale} />
          <RegisterPaymentForm saleId={sale.id} pendingBalance={sale.pendingBalance} />
          <PaymentHistorySection payments={sale.payments} />
        </div>
      );
  }
}

/**
 * Loaded sale: the form only when the backend would accept a payment. If a
 * refusal reloads the sale or the register and the form goes away, focus
 * follows to the heading of the new state.
 */
function RegisterPaymentContent({ sale }: RegisterPaymentContentProps) {
  const { availability, checkAgain, isCheckingAgain } =
    useSalePaymentAvailability(sale);
  const stateContainerRef = useFocusStateAfterFormReplaced(availability);

  return (
    <div ref={stateContainerRef}>
      <RegisterPaymentState
        sale={sale}
        availability={availability}
        checkAgain={checkAgain}
        isCheckingAgain={isCheckingAgain}
      />
    </div>
  );
}

export { RegisterPaymentContent };
