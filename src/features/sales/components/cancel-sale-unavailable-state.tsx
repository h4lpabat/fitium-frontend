import { Ban, LockKeyhole } from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/shared/ui/atoms/button";
import { RetryButton } from "@/shared/ui/molecules/retry-button";
import { EmptyState, ErrorState } from "@/shared/ui/molecules/state-view";

type SaleDetailLinkProps = {
  saleId: string;
};

function SaleDetailLink({ saleId }: SaleDetailLinkProps) {
  return (
    <Button asChild>
      <Link to={`/ventas/${encodeURIComponent(saleId)}`}>Ver la venta</Link>
    </Button>
  );
}

/** The sale was already cancelled: nothing left to do here. */
function SaleAlreadyCancelledState({ saleId }: SaleDetailLinkProps) {
  return (
    <EmptyState
      icon={Ban}
      title="Esta venta ya está anulada"
      description="No se puede anular dos veces. En el detalle ves cuándo, quién y por qué se anuló."
      actions={<SaleDetailLink saleId={saleId} />}
    />
  );
}

/** Backend rule: a sale is cancelled only while its own register is open. */
function SaleRegisterClosedState({ saleId }: SaleDetailLinkProps) {
  return (
    <EmptyState
      icon={LockKeyhole}
      title="Ya no se puede anular esta venta"
      description="Solo se puede anular mientras siga abierta la caja en la que se registró. Esa caja ya se cerró."
      actions={<SaleDetailLink saleId={saleId} />}
    />
  );
}

type RegisterCheckFailedStateProps = SaleDetailLinkProps & {
  onRetry: () => unknown;
  isRetrying: boolean;
};

/** The open register could not be read, so it is unknown if it can be cancelled. */
function RegisterCheckFailedState({
  saleId,
  onRetry,
  isRetrying,
}: RegisterCheckFailedStateProps) {
  return (
    <ErrorState
      title="No pudimos comprobar la caja"
      description="Para anular una venta su caja debe seguir abierta y no pudimos consultarla. Revisa tu conexión e inténtalo de nuevo."
      actions={
        <RetryButton
          onRetry={onRetry}
          isRetrying={isRetrying}
          loadingMessage="Comprobando la caja…"
        />
      }
      secondaryAction={
        <Button asChild variant="ghost" size="sm">
          <Link to={`/ventas/${encodeURIComponent(saleId)}`}>Ver la venta</Link>
        </Button>
      }
    />
  );
}

export {
  RegisterCheckFailedState,
  SaleAlreadyCancelledState,
  SaleRegisterClosedState,
};
