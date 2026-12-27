import { ArrowLeft } from "lucide-react";
import { Link, useParams } from "react-router-dom";

import { Button } from "@/shared/ui/atoms/button";
import { PageHeader } from "@/shared/ui/atoms/page-header";
import { QueryStateView } from "@/shared/ui/organisms/query-state-view";

import { getSaleDetailErrorMessage, isSaleNotFoundError } from "../api/sale.api";
import { CancelSaleContent } from "../components/cancel-sale-content";
import { CancelSaleLoadingSkeleton } from "../components/cancel-sale-loading-skeleton";
import { SaleNotFoundState } from "../components/sale-not-found-state";
import { useSaleDetailQuery } from "../hooks/use-sale-detail-query";
import { formatSaleNumber } from "../utils/sale-number";

/**
 * Cancel a sale (`/ventas/:id/anular`): what the cancellation does, the
 * mandatory reason and the destructive confirmation. Offered only while the
 * sale is not cancelled and its register is still open.
 */
function CancelSalePage() {
  const { id: saleId } = useParams<{ id: string }>();
  const saleQuery = useSaleDetailQuery(saleId);
  const isSaleMissing =
    saleQuery.isError && isSaleNotFoundError(saleQuery.error);
  // Only a loaded sale names the title: the raw URL id may not be a sale.
  const loadedSale = saleQuery.data;
  const pageTitle = loadedSale
    ? `Anular venta ${formatSaleNumber(loadedSale.saleNumber)}`
    : "Anular venta";
  const backPath = saleId ? `/ventas/${encodeURIComponent(saleId)}` : "/ventas";

  return (
    <div className="space-y-8">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-3">
          <Link to={backPath}>
            <ArrowLeft aria-hidden="true" />
            Volver a la venta
          </Link>
        </Button>
      </div>

      <PageHeader
        title={pageTitle}
        description="Revisa qué cambia, escribe el motivo y confirma la anulación."
      />

      {isSaleMissing ? (
        <SaleNotFoundState />
      ) : (
        <QueryStateView
          query={saleQuery}
          loadingTitle="Cargando la venta"
          loading={<CancelSaleLoadingSkeleton label="Cargando la venta" />}
          errorTitle="No pudimos cargar la venta"
          errorFallback="Revisa tu conexión e inténtalo de nuevo."
          getErrorMessage={getSaleDetailErrorMessage}
          idle={<SaleNotFoundState />}
        >
          {(sale) => <CancelSaleContent sale={sale} />}
        </QueryStateView>
      )}
    </div>
  );
}

export { CancelSalePage };
