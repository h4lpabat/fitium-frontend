import { useQueryClient } from "@tanstack/react-query";

import { isSessionExpiredError, isUncertainWriteError } from "@/shared/api/http";
import { queryKeys } from "@/shared/api/query-keys";
import { useToastMutation } from "@/shared/hooks/use-toast-mutation";
import { formatCurrency } from "@/shared/utils/format";

import {
  getRegisterPaymentErrorMessage,
  registerPayment,
  type RegisterPaymentInput,
} from "../api/register-payment.api";
import type { RegisterPaymentOutput } from "../api/register-payment-response";
import type { SaleDetailOutput } from "../api/sale-response";

type UseRegisterPaymentMutationOptions = {
  onRegistered: (registeredPayment: RegisterPaymentOutput) => void;
  /** The payment was sent but no answer came back: it may be saved. */
  onUncertainResult?: (paymentInput: RegisterPaymentInput) => void;
};

/**
 * Everything a payment changes on the backend: the sale (balance, status and
 * payments, in the list and the detail), the customer's history and balance,
 * and the open register (its totals). Memberships, stock and inventory are
 * not touched by `RegisterInstallmentPaymentUseCase`.
 */
const PAYMENT_AFFECTED_KEYS = [
  queryKeys.sales.all,
  queryKeys.customers.all,
  queryKeys.cashRegisters.all,
] as const;

/**
 * Same-shape update of a cached sale detail: the new payment and the balance
 * and status the server returned. The answer's `sale` is a partial header, so
 * it is never stored as a sale by itself.
 */
function addRegisteredPayment(
  saleDetail: SaleDetailOutput,
  { payment, sale }: RegisterPaymentOutput,
): SaleDetailOutput {
  const updatedHeader = {
    ...saleDetail,
    total: sale.total,
    pendingBalance: sale.pendingBalance,
    status: sale.status,
  };

  // A refetch that landed first may already list it.
  if (saleDetail.payments.some((cachedPayment) => cachedPayment.id === payment.id)) {
    return updatedHeader;
  }

  return {
    ...updatedHeader,
    payments: [
      ...saleDetail.payments,
      {
        id: payment.id,
        amount: payment.amount,
        method: payment.method,
        createdAt: payment.createdAt,
      },
    ],
  };
}

function getSuccessDescription({ payment, sale }: RegisterPaymentOutput) {
  const registeredAmount = `Se registró ${formatCurrency(payment.amount)}.`;

  return sale.pendingBalance > 0
    ? `${registeredAmount} Saldo pendiente: ${formatCurrency(sale.pendingBalance)}.`
    : `${registeredAmount} La venta quedó pagada.`;
}

/**
 * Registers a payment. On success the cached detail (if any) shows it at
 * once and every affected screen reloads; on a refusal the sale and the open
 * register are reloaded so the screen shows the current balance and register.
 */
export function useRegisterPaymentMutation({
  onRegistered,
  onUncertainResult,
}: UseRegisterPaymentMutationOptions) {
  const queryClient = useQueryClient();

  return useToastMutation<RegisterPaymentOutput, RegisterPaymentInput>({
    mutationFn: (paymentInput) => registerPayment(paymentInput),
    invalidateKeys: PAYMENT_AFFECTED_KEYS,
    successToast: (registeredPayment) => ({
      title: "Abono registrado",
      description: getSuccessDescription(registeredPayment),
    }),
    errorDisplay: "inline",
    getErrorMessage: getRegisterPaymentErrorMessage,
    onSuccess: (registeredPayment) => {
      const saleDetailKey = queryKeys.sales.detail(registeredPayment.sale.id);
      const cachedSaleDetail =
        queryClient.getQueryData<SaleDetailOutput>(saleDetailKey);

      if (cachedSaleDetail) {
        queryClient.setQueryData(
          saleDetailKey,
          addRegisteredPayment(cachedSaleDetail, registeredPayment),
        );
      }
      onRegistered(registeredPayment);
    },
    onError: (error, paymentInput) => {
      if (isSessionExpiredError(error)) {
        return;
      }
      if (isUncertainWriteError(error)) {
        // Every key was already invalidated; a new detail refetch here would
        // cancel the re-read that decides whether the payment was saved.
        onUncertainResult?.(paymentInput);
        return;
      }

      const { saleId } = paymentInput;
      void queryClient.invalidateQueries({
        queryKey: queryKeys.sales.detail(saleId),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.cashRegisters.open(),
      });
    },
  });
}
