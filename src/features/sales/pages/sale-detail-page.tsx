import { ArrowLeft } from "lucide-react";
import { Link, useParams } from "react-router-dom";

import { Button } from "@/shared/ui/atoms/button";
import { PageHeader } from "@/shared/ui/atoms/page-header";
import { QueryStateView } from "@/shared/ui/organisms/query-state-view";

import { getSaleDetailErrorMessage, isSaleNotFoundError } from "../api/sale.api";
import { SaleCancelAction } from "../components/sale-cancel-action";
import { SaleDetailContent } from "../components/sale-detail-content";
import { SaleDetailLoadingSkeleton } from "../components/sale-detail-loading-skeleton";
import { SaleNotFoundState } from "../components/sale-not-found-state";
import { SaleRegisterPaymentAction } from "../components/sale-register-payment-action";
import { useSaleDetailQuery } from "../hooks/use-sale-detail-query";
import { getSaleShortNumber } from "../utils/sale-list";

/**
 * Sale detail (`/ventas/:id`). Actions, when the backend would accept them:
 * registering a payment (main action) and cancelling the sale.
 */
function SaleDetailPage() {
  const { id: saleId } = useParams<{ id: string }>();
  const saleQuery = useSaleDetailQuery(saleId);
  const isSaleMissing =
    saleQuery.isError && isSaleNotFoundError(saleQuery.error);
  // Only a loaded sale names the title: the raw URL id may not be a sale.
  const loadedSale = saleQuery.data;
  const pageTitle = loadedSale
    ? `Detalle de venta #${getSaleShortNumber(loadedSale.id)}`
    : "Detalle de venta";

  return (
    <div className="space-y-8">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-3">
          <Link to="/ventas">
            <ArrowLeft aria-hidden="true" />
            Volver a ventas
          </Link>
        </Button>
      </div>

      <PageHeader
        title={pageTitle}
        description="Consulta los datos, las líneas, los pagos y el saldo de la venta."
        action={
          loadedSale ? (
            <>
              <SaleRegisterPaymentAction sale={loadedSale} />
              <SaleCancelAction sale={loadedSale} />
            </>
          ) : null
        }
      />

      {isSaleMissing ? (
        <SaleNotFoundState />
      ) : (
        <QueryStateView
          query={saleQuery}
          loadingTitle="Cargando la venta"
          loading={<SaleDetailLoadingSkeleton />}
          errorTitle="No pudimos cargar la venta"
          errorFallback="Revisa tu conexión e inténtalo de nuevo."
          getErrorMessage={getSaleDetailErrorMessage}
          idle={<SaleNotFoundState />}
        >
          {(sale) => <SaleDetailContent sale={sale} />}
        </QueryStateView>
      )}
    </div>
  );
}

export { SaleDetailPage };
