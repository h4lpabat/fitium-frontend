import { useQueryClient } from "@tanstack/react-query";

import { useAuthStore } from "@/features/auth";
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
import { checkUncertainPayment } from "./check-uncertain-payment";
import {
  forgetPaymentIdempotencyKey,
  getPaymentIdempotencyKey,
} from "./payment-idempotency-keys";
import {
  getPaymentAttemptStore,
  getRegisterPaymentMutationKey,
} from "./payment-attempt-store";

type UseRegisterPaymentMutationOptions = {
  /** Sale the payments go to: keys the mutation so a lock survives navigation. */
  saleId: string;
  /**
   * Runs even if the screen that sent it is gone: never navigate from here
   * (use the `mutate` call's own `onSuccess`).
   */
  onRegistered?: (registeredPayment: RegisterPaymentOutput) => void;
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
        cashRegisterId: payment.cashRegisterId,
        userId: payment.userId,
        amount: payment.amount,
        method: payment.method,
        createdAt: payment.createdAt,
      },
    ],
  };
}

/** Shown when the server answered with a payment the sale already had. */
export const REPLAYED_PAYMENT_MESSAGE =
  "Ese abono ya estaba registrado; no se registró uno nuevo. Revisa el saldo de la venta.";

/**
 * The server answered with a payment that was already on the sale before
 * sending (the key of an older payment was replayed): nothing new was saved.
 */
class ReplayedPaymentError extends Error {
  constructor() {
    super(REPLAYED_PAYMENT_MESSAGE);
    this.name = "ReplayedPaymentError";
  }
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
 * An uncertain result starts the check of the attempt in the store (kept by
 * the caller before sending), whether or not the screen is still open.
 */
export function useRegisterPaymentMutation({
  saleId,
  onRegistered,
}: UseRegisterPaymentMutationOptions) {
  const queryClient = useQueryClient();
  const attemptStore = getPaymentAttemptStore(queryClient);

  return useToastMutation<RegisterPaymentOutput, RegisterPaymentInput>({
    mutationKey: getRegisterPaymentMutationKey(saleId),
    mutationFn: async (paymentInput) => {
      const knownPaymentIds =
        attemptStore.getRecord(paymentInput.saleId)?.attempt.knownPaymentIds ?? [];
      const registeredPayment = await registerPayment(
        paymentInput,
        getPaymentIdempotencyKey(paymentInput.saleId, {
          amount: paymentInput.amount,
          method: paymentInput.method,
          userId: useAuthStore.getState().user?.id ?? null,
        }),
      );

      // Defense in depth: never report an old payment as the one just made.
      if (knownPaymentIds.includes(registeredPayment.payment.id)) {
        throw new ReplayedPaymentError();
      }

      return registeredPayment;
    },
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
      attemptStore.setRecord(registeredPayment.sale.id, null);
      forgetPaymentIdempotencyKey(registeredPayment.sale.id);
      onRegistered?.(registeredPayment);
    },
    onError: (error, paymentInput) => {
      const pendingAttempt = attemptStore.getRecord(paymentInput.saleId)?.attempt;

      if (isUncertainWriteError(error)) {
        // The key stays: re-sending this same payment must reuse it.
        if (!pendingAttempt) {
          return;
        }
        // Every key was already invalidated; the check re-reads the sale (a
        // second refetch here would cancel that read).
        void checkUncertainPayment(queryClient, paymentInput.saleId, pendingAttempt);
        return;
      }

      // Any other error is a definite answer: nothing was saved.
      attemptStore.setRecord(paymentInput.saleId, null);
      forgetPaymentIdempotencyKey(paymentInput.saleId);
      if (isSessionExpiredError(error)) {
        return;
      }

      void queryClient.invalidateQueries({
        queryKey: queryKeys.sales.detail(paymentInput.saleId),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.cashRegisters.open(),
      });
    },
  });
}
