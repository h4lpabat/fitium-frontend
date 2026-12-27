import { useChargeSaleForm } from "../hooks/use-charge-sale-form";
import type { CatalogReadFailure } from "../hooks/use-current-sale-cart-review";
import type { SaleAttemptState } from "../hooks/use-sale-attempt";
import type { SaleTargetCustomer } from "../hooks/use-sale-target-customer";
import type { SaleCartReview } from "../utils/sale-cart-review";
import { ChargeSalePaymentSection } from "./charge-sale-payment-section";
import { ChargeSaleSummary } from "./charge-sale-summary";
import { SaleCustomerPicker } from "./sale-customer-picker";
import { SaleMembershipSummary } from "./sale-membership-summary";
import { SaleTargetCustomerNotice } from "./sale-target-customer-notice";

type ChargeSaleFormProps = {
  targetCustomer: SaleTargetCustomer;
  cashRegisterId: string;
  review: SaleCartReview;
  refreshFailure: CatalogReadFailure | null;
  saleAttempt: SaleAttemptState;
  onUpdateCart: () => void;
};

/** Customer, payment and summary of the sale; one primary action. */
function ChargeSaleForm({
  targetCustomer,
  cashRegisterId,
  review,
  refreshFailure,
  saleAttempt,
  onUpdateCart,
}: ChargeSaleFormProps) {
  const chargeForm = useChargeSaleForm({
    targetCustomer,
    cashRegisterId,
    review,
    saleAttempt,
    hasCatalogRefreshFailed: refreshFailure !== null,
  });
  const planLine = review.currentLines.find((line) => line.entry.kind === "plan") ?? null;

  return (
    <form
      onSubmit={chargeForm.handleFormSubmit}
      noValidate
      aria-busy={chargeForm.isSubmitting ? true : undefined}
      className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_23rem] xl:grid-cols-[minmax(0,1fr)_25rem]"
    >
      <div className="min-w-0 space-y-6">
        {targetCustomer.status === "ready" ? null : (
          <SaleTargetCustomerNotice targetCustomer={targetCustomer} />
        )}
        <SaleCustomerPicker
          selectedCustomer={chargeForm.selectedCustomer}
          onSelectCustomer={chargeForm.selectCustomer}
          isRequired={chargeForm.hasPlan}
          error={chargeForm.form.formState.errors.customerId?.message}
          isReadOnly={chargeForm.isSubmitting}
          searchInputRef={chargeForm.customerSearchRef}
        />
        {planLine ? (
          <SaleMembershipSummary planLine={planLine} customer={chargeForm.selectedCustomer} />
        ) : null}
        <ChargeSalePaymentSection chargeForm={chargeForm} />
      </div>
      <aside className="lg:sticky lg:top-28">
        <ChargeSaleSummary
          review={review}
          chargeForm={chargeForm}
          refreshFailure={refreshFailure}
          saleAttempt={saleAttempt}
          onUpdateCart={onUpdateCart}
        />
      </aside>
    </form>
  );
}

export { ChargeSaleForm };
