import { useQueryClient } from "@tanstack/react-query";

import { isSessionExpiredError } from "@/shared/api/http";
import { queryKeys } from "@/shared/api/query-keys";
import { useToastMutation } from "@/shared/hooks/use-toast-mutation";

import { cancelSale, getCancelSaleErrorMessage } from "../api/cancel-sale.api";
import type { SaleDetailOutput } from "../api/sale-response";

type CancelSaleVariables = {
  saleId: string;
  /** Already normalized (`normalizeCancelSaleReason`). */
  reason: string;
};

type UseCancelSaleMutationOptions = {
  onCancelled: (cancelledSale: SaleDetailOutput) => void;
};

/**
 * Everything a cancellation changes on the backend: the sale (list and
 * detail), product stock and its movements, the sale's memberships, the
 * register (its payments stop counting) and the customer's history/balance.
 */
const CANCELLATION_AFFECTED_KEYS = [
  queryKeys.sales.all,
  queryKeys.products.all,
  queryKeys.inventory.all,
  queryKeys.memberships.all,
  queryKeys.cashRegisters.all,
  queryKeys.customers.all,
] as const;

/**
 * Cancels a sale. On success the detail cache gets the cancelled sale at once;
 * on a refusal (register closed, already cancelled...) the sale and the open
 * register are reloaded so the screen reflects why.
 */
export function useCancelSaleMutation({
  onCancelled,
}: UseCancelSaleMutationOptions) {
  const queryClient = useQueryClient();

  return useToastMutation<SaleDetailOutput, CancelSaleVariables>({
    mutationFn: ({ saleId, reason }) => cancelSale(saleId, reason),
    invalidateKeys: CANCELLATION_AFFECTED_KEYS,
    successToast: {
      title: "Venta anulada",
      description:
        "Los productos volvieron al inventario y sus pagos ya no cuentan en la caja.",
    },
    errorDisplay: "inline",
    getErrorMessage: getCancelSaleErrorMessage,
    onSuccess: (cancelledSale) => {
      queryClient.setQueryData(
        queryKeys.sales.detail(cancelledSale.id),
        cancelledSale,
      );
      onCancelled(cancelledSale);
    },
    onError: (error, { saleId }) => {
      if (isSessionExpiredError(error)) {
        return;
      }

      void queryClient.invalidateQueries({
        queryKey: queryKeys.sales.detail(saleId),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.cashRegisters.open(),
      });
    },
  });
}
