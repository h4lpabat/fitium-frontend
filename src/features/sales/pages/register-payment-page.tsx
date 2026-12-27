import { ArrowLeft } from "lucide-react";
import { Link, useParams } from "react-router-dom";

import { Button } from "@/shared/ui/atoms/button";
import { PageHeader } from "@/shared/ui/atoms/page-header";
import { QueryStateView } from "@/shared/ui/organisms/query-state-view";
import { cn } from "@/shared/utils/utils";

import { getSaleDetailErrorMessage, isSaleNotFoundError } from "../api/sale.api";
import { RegisterPaymentContent } from "../components/register-payment-content";
import { RegisterPaymentLoadingSkeleton } from "../components/register-payment-loading-skeleton";
import { SaleNotFoundState } from "../components/sale-not-found-state";
import { useSaleDetailQuery } from "../hooks/use-sale-detail-query";
import { useUncertainPaymentReconciliation } from "../hooks/use-uncertain-payment-reconciliation";
import { formatSaleNumber } from "../utils/sale-number";

const LOADING_LABEL = "Cargando la venta";

/**
 * Register a payment (`/ventas/:id/abono`) on an installments sale. The
 * balance shown and used as the limit is always the one read from the server
 * when the page opens, never a cached one from another screen.
 */
function RegisterPaymentPage() {
  const { id: saleId } = useParams<{ id: string }>();
  const saleQuery = useSaleDetailQuery(saleId);
  const reconciliation = useUncertainPaymentReconciliation(saleId ?? "");
  const isBackLocked = reconciliation.isSubmitLocked;
  const isSaleMissing =
    saleQuery.isError && isSaleNotFoundError(saleQuery.error);
  const isBalanceFromServer = saleQuery.isFetchedAfterMount;
  // Only a loaded sale names the title: the raw URL id may not be a sale.
  const loadedSale = saleQuery.data;
  const pageTitle = loadedSale
    ? `Registrar abono a la venta ${formatSaleNumber(loadedSale.saleNumber)}`
    : "Registrar abono";
  const backPath = saleId ? `/ventas/${encodeURIComponent(saleId)}` : "/ventas";

  return (
    <div className="space-y-8">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-3">
          <Link
            to={backPath}
            aria-disabled={isBackLocked ? true : undefined}
            tabIndex={isBackLocked ? -1 : undefined}
            className={cn(isBackLocked && "pointer-events-none opacity-50")}
            onClick={(clickEvent) => {
              // Leaving mid-send must not look like «it did not go through».
              if (isBackLocked) {
                clickEvent.preventDefault();
              }
            }}
          >
            <ArrowLeft aria-hidden="true" />
            Volver a la venta
          </Link>
        </Button>
      </div>

      <PageHeader
        title={pageTitle}
        description="Registra lo que paga el cliente de una venta a plazos. El dinero entra en la caja abierta."
      />

      {isSaleMissing ? (
        <SaleNotFoundState />
      ) : (
        <QueryStateView
          query={saleQuery}
          loadingTitle={LOADING_LABEL}
          loading={<RegisterPaymentLoadingSkeleton label={LOADING_LABEL} />}
          errorTitle="No pudimos cargar la venta"
          errorFallback="Revisa tu conexión e inténtalo de nuevo."
          getErrorMessage={getSaleDetailErrorMessage}
          idle={<SaleNotFoundState />}
          // While an uncertain payment is checked the locked form stays, with
          // its own «check again», instead of a generic load error.
          keepDataOnError={reconciliation.isSubmitLocked}
        >
          {(sale) =>
            isBalanceFromServer ? (
              <RegisterPaymentContent sale={sale} reconciliation={reconciliation} />
            ) : (
              <RegisterPaymentLoadingSkeleton label={LOADING_LABEL} />
            )
          }
        </QueryStateView>
      )}
    </div>
  );
}

export { RegisterPaymentPage };
