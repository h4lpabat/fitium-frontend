import { CircleAlert, Hourglass } from "lucide-react";

import { RetryButton } from "@/shared/ui/molecules/retry-button";
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui/organisms/alert";
import { FormErrorAlert } from "@/shared/ui/organisms/form-error-alert";

import type { SaleAttemptState } from "../hooks/use-sale-attempt";

type ChargeSaleAttemptAlertProps = {
  saleAttempt: SaleAttemptState;
  serverErrorMessage: string | null;
  /** The cashier edited the sale after «not found»: the notice is outdated. */
  isNotRegisteredNoticeHidden: boolean;
};

/**
 * Outcome of the last sale sent: being checked, check failed (with «check
 * again»), proved missing, or the server's refusal.
 */
function ChargeSaleAttemptAlert({
  saleAttempt,
  serverErrorMessage,
  isNotRegisteredNoticeHidden,
}: ChargeSaleAttemptAlertProps) {
  switch (saleAttempt.status) {
    case "checking":
      return (
        <Alert variant="warning">
          <Hourglass aria-hidden="true" />
          <AlertTitle>Comprobando si la venta se registró</AlertTitle>
          <AlertDescription>
            No sabemos todavía si la venta se registró. Estamos revisando las ventas de hoy antes
            de dejarte cobrar de nuevo.
          </AlertDescription>
        </Alert>
      );
    case "check-failed":
      return (
        <Alert variant="destructive">
          <CircleAlert aria-hidden="true" />
          <AlertTitle>No sabemos si la venta se registró</AlertTitle>
          <AlertDescription className="space-y-3">
            <p>
              No pudimos comprobar si la venta se registró. Revisa tu conexión y comprueba de nuevo
              antes de volver a cobrar.
            </p>
            <RetryButton
              variant="outline"
              size="sm"
              onRetry={saleAttempt.checkAgain}
              isRetrying={false}
              loadingMessage="Comprobando la venta…"
            >
              Comprobar de nuevo
            </RetryButton>
          </AlertDescription>
        </Alert>
      );
    case "not-registered":
      if (isNotRegisteredNoticeHidden) {
        return null;
      }
      return (
        <FormErrorAlert
          title="La venta no se registró"
          message="La venta no aparece entre las ventas de hoy. Puedes intentarlo de nuevo."
        />
      );
    default:
      return (
        <FormErrorAlert
          title="No se pudo registrar la venta"
          message={saleAttempt.isSubmitLocked ? undefined : (serverErrorMessage ?? undefined)}
        />
      );
  }
}

export { ChargeSaleAttemptAlert };
