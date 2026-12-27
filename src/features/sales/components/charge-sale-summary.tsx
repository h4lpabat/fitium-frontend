import { ArrowLeft, Check } from "lucide-react";
import { useId } from "react";
import { Link } from "react-router-dom";

import { Button } from "@/shared/ui/atoms/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/shared/ui/atoms/card";
import { MoneyAmount } from "@/shared/ui/atoms/money-amount";
import { SubmitButton } from "@/shared/ui/molecules/submit-button";
import { formatDisplayName } from "@/shared/utils/display-text";
import { cn } from "@/shared/utils/utils";

import type { ChargeSaleFormController } from "../hooks/use-charge-sale-form";
import type { CatalogReadFailure } from "../hooks/use-current-sale-cart-review";
import type { SaleAttemptState } from "../hooks/use-sale-attempt";
import { getNewSalePath } from "../utils/new-sale-path";
import type { SaleCartReview } from "../utils/sale-cart-review";
import { CatalogRefreshFailedAlert } from "./catalog-refresh-failed-alert";
import { ChargeSaleAttemptAlert } from "./charge-sale-attempt-alert";
import { SaleCartChangesAlert } from "./sale-cart-changes-alert";

type ChargeSaleSummaryProps = {
  review: SaleCartReview;
  chargeForm: ChargeSaleFormController;
  refreshFailure: CatalogReadFailure | null;
  saleAttempt: SaleAttemptState;
  onUpdateCart: () => void;
};

/**
 * Lines and total with the server's CURRENT prices (what will be charged),
 * the changes to review, the outcome of the last attempt and the actions.
 */
function ChargeSaleSummary({
  review,
  chargeForm,
  refreshFailure,
  saleAttempt,
  onUpdateCart,
}: ChargeSaleSummaryProps) {
  const headingId = useId();
  const { isSubmitting, isInstallments } = chargeForm;

  return (
    <section aria-labelledby={headingId}>
      <Card>
        <CardHeader>
          <CardTitle as="h2" id={headingId}>
            Resumen de la venta
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <CatalogRefreshFailedAlert refreshFailure={refreshFailure} />
          <SaleCartChangesAlert changes={review.changes} onUpdateCart={onUpdateCart} />
          <ul aria-label="Productos por cobrar" className="space-y-3">
            {review.currentLines.map((line) => (
              <li key={line.entry.id} className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{formatDisplayName(line.entry.name)}</p>
                  <p className="text-xs text-muted-foreground tabular-nums">x{line.quantity}</p>
                </div>
                <MoneyAmount amount={line.entry.price * line.quantity} className="shrink-0 text-sm font-medium" />
              </li>
            ))}
          </ul>
          <div className="flex items-end justify-between gap-4 border-t border-border/60 pt-4">
            <div>
              <p className="text-sm font-medium">Total a cobrar</p>
              <p className="text-xs text-muted-foreground">Con los precios actuales del servidor.</p>
            </div>
            <MoneyAmount amount={chargeForm.total} className="text-2xl font-semibold tracking-tight" />
          </div>
          {isInstallments ? (
            <div className="flex items-center justify-between gap-4 rounded-xl bg-muted/40 px-3 py-2">
              <span className="text-sm text-muted-foreground">Saldo pendiente</span>
              <MoneyAmount amount={chargeForm.pendingBalance} className="text-sm font-semibold" />
            </div>
          ) : null}
        </CardContent>
        <CardFooter className="flex-col items-stretch gap-3">
          <ChargeSaleAttemptAlert
            saleAttempt={saleAttempt}
            serverErrorMessage={chargeForm.serverErrorMessage}
            isNotRegisteredNoticeHidden={chargeForm.isNotRegisteredNoticeHidden}
          />
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <Button asChild variant="outline" className={cn(isSubmitting && "pointer-events-none opacity-50")}>
              <Link
                to={getNewSalePath(chargeForm.customerId)}
                aria-disabled={isSubmitting ? true : undefined}
                tabIndex={isSubmitting ? -1 : undefined}
                onClick={(clickEvent) => {
                  // Leaving mid-send must not look like «it did not go through».
                  if (isSubmitting) clickEvent.preventDefault();
                }}
              >
                <ArrowLeft aria-hidden="true" />
                Volver al carrito
              </Link>
            </Button>
            <SubmitButton
              pending={isSubmitting}
              disabled={!chargeForm.canSubmit}
              label="Confirmar venta"
              pendingLabel={saleAttempt.isSubmitLocked ? "Comprobando…" : "Registrando…"}
              icon={Check}
            />
          </div>
        </CardFooter>
      </Card>
    </section>
  );
}

export { ChargeSaleSummary };
