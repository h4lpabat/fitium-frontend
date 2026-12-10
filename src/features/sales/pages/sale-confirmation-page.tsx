import { CheckCircle2, Plus, ReceiptText } from "lucide-react";
import { Link, Navigate, useLocation, useParams } from "react-router-dom";

import { useDocumentTitle } from "@/shared/hooks/use-document-title";
import { Button } from "@/shared/ui/atoms/button";

import { SaleConfirmationSummary } from "../components/sale-confirmation-summary";
import { readSaleConfirmationState } from "../utils/sale-confirmation";

/**
 * `/ventas/:id/confirmacion`: success screen only right after charging (the
 * charge screen passes the registered sale in the navigation state). Any
 * other visit (old link, reload) goes to the sale detail instead.
 */
function SaleConfirmationPage() {
  useDocumentTitle("Venta registrada");
  const { id: saleId } = useParams();
  const location = useLocation();
  const confirmation = readSaleConfirmationState(location.state, saleId);

  if (!confirmation || !saleId) {
    return <Navigate to={saleId ? `/ventas/${encodeURIComponent(saleId)}` : "/ventas"} replace />;
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <header className="rounded-3xl bg-card px-6 py-8 text-center shadow-sm sm:px-10">
        <span className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-success/10 text-success">
          <CheckCircle2 className="size-7" aria-hidden="true" />
        </span>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Venta registrada correctamente</h1>
        <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground">
          La venta quedó guardada en la caja abierta.
        </p>
      </header>

      <SaleConfirmationSummary
        createdSale={confirmation.createdSale}
        expectedTotal={confirmation.expectedTotal}
      />

      <div className="grid gap-2 sm:grid-cols-2">
        <Button asChild variant="outline">
          <Link to={`/ventas/${encodeURIComponent(saleId)}`}>
            <ReceiptText aria-hidden="true" />
            Ver la venta
          </Link>
        </Button>
        <Button asChild>
          <Link to="/ventas/nueva">
            <Plus aria-hidden="true" />
            Nueva venta
          </Link>
        </Button>
      </div>
    </div>
  );
}

export { SaleConfirmationPage };
