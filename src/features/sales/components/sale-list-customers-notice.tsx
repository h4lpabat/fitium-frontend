import { UserX } from "lucide-react";

import { RetryButton } from "@/shared/ui/molecules/retry-button";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/shared/ui/organisms/alert";

type SaleListCustomersNoticeProps = {
  onRetry: () => unknown;
  isRetrying: boolean;
};

/**
 * The sales loaded but the customer names did not: the list stays usable and
 * this notice explains the «Cliente no disponible» names, with a retry.
 */
function SaleListCustomersNotice({
  onRetry,
  isRetrying,
}: SaleListCustomersNoticeProps) {
  return (
    <Alert variant="warning" aria-labelledby="sales-customers-notice-title">
      <UserX aria-hidden="true" />
      <AlertTitle id="sales-customers-notice-title">
        No pudimos cargar los nombres de los clientes
      </AlertTitle>
      <AlertDescription className="flex flex-wrap items-center gap-3">
        <span>Las ventas se muestran, pero sin el nombre del cliente.</span>
        <RetryButton
          onRetry={onRetry}
          isRetrying={isRetrying}
          focusTarget="sales-filters-title"
        />
      </AlertDescription>
    </Alert>
  );
}

export { SaleListCustomersNotice };
