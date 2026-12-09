import type { SaleDetailOutput } from "../api/sale-response";
import { PaymentHistorySection } from "./payment-history-section";
import { SaleCancellationSection } from "./sale-cancellation-section";
import { SaleLinesSection } from "./sale-lines-section";
import { SaleMembershipsSection } from "./sale-memberships-section";
import { SaleSummaryCard } from "./sale-summary-card";
import { SaleTotalsSection } from "./sale-totals-section";

type SaleDetailContentProps = {
  sale: SaleDetailOutput;
};

/** Loaded sale: summary, cancellation, lines, membership, payments, totals. */
function SaleDetailContent({ sale }: SaleDetailContentProps) {
  return (
    <div className="space-y-8">
      <SaleSummaryCard sale={sale} />
      <SaleCancellationSection sale={sale} />
      <SaleLinesSection saleItems={sale.items} />
      <SaleMembershipsSection
        memberships={sale.memberships}
        saleItems={sale.items}
      />
      <PaymentHistorySection payments={sale.payments} />
      <SaleTotalsSection sale={sale} />
    </div>
  );
}

export { SaleDetailContent };
