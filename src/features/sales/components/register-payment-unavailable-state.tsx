import { Ban, CircleCheck, LockKeyhole, ReceiptText, Unlock } from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/shared/ui/atoms/button";
import { RetryButton } from "@/shared/ui/molecules/retry-button";
import { EmptyState, ErrorState } from "@/shared/ui/molecules/state-view";

type SaleLinkProps = {
  saleId: string;
};

function SaleDetailLink({
  saleId,
  isSecondary = false,
}: SaleLinkProps & { isSecondary?: boolean }) {
  return (
    <Button
      asChild
      variant={isSecondary ? "ghost" : "default"}
      size={isSecondary ? "sm" : "default"}
    >
      <Link to={`/ventas/${encodeURIComponent(saleId)}`}>Ver la venta</Link>
    </Button>
  );
}

/** Backend rule: only installments sales receive payments. */
function SaleNotInstallmentsState({ saleId }: SaleLinkProps) {
  return (
    <EmptyState
      icon={ReceiptText}
      title="Esta venta no admite abonos"
      description="Se pagó de contado: los abonos solo se registran en ventas a plazos."
      actions={<SaleDetailLink saleId={saleId} />}
    />
  );
}

function SaleCancelledForPaymentState({ saleId }: SaleLinkProps) {
  return (
    <EmptyState
      icon={Ban}
      title="Esta venta está anulada"
      description="Una venta anulada ya no recibe abonos. En el detalle ves cuándo y por qué se anuló."
      actions={<SaleDetailLink saleId={saleId} />}
    />
  );
}

function SalePaidState({ saleId }: SaleLinkProps) {
  return (
    <EmptyState
      icon={CircleCheck}
      title="Esta venta ya está pagada"
      description="No tiene saldo pendiente, así que no hay nada que abonar."
      actions={<SaleDetailLink saleId={saleId} />}
    />
  );
}

/** Backend rule: the payment goes into the register that is open right now. */
function NoOpenRegisterState({ saleId }: SaleLinkProps) {
  return (
    <EmptyState
      icon={LockKeyhole}
      title="No hay una caja abierta"
      description="El abono entra en la caja abierta. Abre la caja y vuelve a esta venta para registrarlo."
      actions={
        <Button asChild>
          <Link to="/abrir">
            <Unlock aria-hidden="true" />
            Abrir caja
          </Link>
        </Button>
      }
      secondaryAction={<SaleDetailLink saleId={saleId} isSecondary />}
    />
  );
}

type PaymentRegisterCheckFailedStateProps = SaleLinkProps & {
  onRetry: () => unknown;
  isRetrying: boolean;
};

/** The open register could not be read, so it is unknown if a payment fits. */
function PaymentRegisterCheckFailedState({
  saleId,
  onRetry,
  isRetrying,
}: PaymentRegisterCheckFailedStateProps) {
  return (
    <ErrorState
      title="No pudimos comprobar la caja"
      description="Para registrar un abono debe haber una caja abierta y no pudimos consultarla. Revisa tu conexión e inténtalo de nuevo."
      actions={
        <RetryButton
          onRetry={onRetry}
          isRetrying={isRetrying}
          loadingMessage="Comprobando la caja…"
        />
      }
      secondaryAction={<SaleDetailLink saleId={saleId} isSecondary />}
    />
  );
}

export {
  NoOpenRegisterState,
  PaymentRegisterCheckFailedState,
  SaleCancelledForPaymentState,
  SaleNotInstallmentsState,
  SalePaidState,
};
