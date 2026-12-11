import { TriangleAlert } from "lucide-react";

import { getApiErrorMessage } from "@/shared/api/http";
import { RetryButton } from "@/shared/ui/molecules/retry-button";
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui/organisms/alert";

import type { CatalogReadFailure } from "../hooks/use-current-sale-cart-review";

type CatalogRefreshFailedAlertProps = {
  refreshFailure: CatalogReadFailure | null;
};

/**
 * A refresh of the current prices failed after the form was filled in: the
 * form stays as it is, but charging waits until the prices are read again.
 */
function CatalogRefreshFailedAlert({ refreshFailure }: CatalogRefreshFailedAlertProps) {
  if (!refreshFailure) {
    return null;
  }

  return (
    <Alert variant="warning" role="alert">
      <TriangleAlert aria-hidden="true" />
      <AlertTitle>No pudimos actualizar los precios actuales</AlertTitle>
      <AlertDescription className="space-y-3">
        <p>
          {getApiErrorMessage(refreshFailure.error, "Revisa tu conexión.")} Lo que escribiste se
          mantiene; vuelve a intentarlo para poder cobrar.
        </p>
        <RetryButton
          variant="outline"
          size="sm"
          onRetry={refreshFailure.retry}
          isRetrying={refreshFailure.isRetrying}
          loadingMessage="Comprobando precios…"
        />
      </AlertDescription>
    </Alert>
  );
}

export { CatalogRefreshFailedAlert };
