import type { QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { queryKeys } from "@/shared/api/query-keys";
import { formatCurrency } from "@/shared/utils/format";

import type { SaleDetailOutput } from "../api/sale-response";
import { getSaleById } from "../api/sale.api";
import { getPaymentAttemptStore, type PaymentAttempt } from "./payment-attempt-store";
import { forgetPaymentIdempotencyKey } from "./payment-idempotency-keys";

/**
 * How long after the failure a missing payment can still show up: the backend
 * transaction waits up to 5 s for a connection and runs up to 10 s
 * (`unit-of-work.ts`), and the request may arrive late. Counted from the
 * failure, not from sending (the request itself may have taken long), and
 * the same as for sales. Only after this the answer «it is not there» is final.
 */
export const UNCERTAIN_PAYMENT_SETTLE_MILLISECONDS = 30_000;

function waitMilliseconds(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

function isAttemptSaved(sale: SaleDetailOutput, attempt: PaymentAttempt): boolean {
  return sale.payments.some(
    (payment) =>
      !attempt.knownPaymentIds.includes(payment.id) &&
      payment.amount === attempt.amount &&
      payment.method === attempt.method &&
      // Not the register: the backend uses whichever is open when the
      // request arrives (a shift change in between is fine).
      // Another cashier's identical payment must not pass for this one.
      (attempt.userId === null || payment.userId === attempt.userId),
  );
}

/**
 * Reads the sale again after an uncertain payment and records the outcome in
 * the attempt store. It does not depend on any screen being open: leaving the
 * payment page does not stop it, and the page shows its result when reopened.
 */
export async function checkUncertainPayment(
  queryClient: QueryClient,
  saleId: string,
  uncheckedAttempt: PaymentAttempt,
): Promise<void> {
  const failedAtMilliseconds = uncheckedAttempt.failedAtMilliseconds ?? Date.now();
  const attempt: PaymentAttempt = { ...uncheckedAttempt, failedAtMilliseconds };
  const store = getPaymentAttemptStore(queryClient);
  const saleDetailKey = queryKeys.sales.detail(saleId);
  store.setRecord(saleId, { attempt, status: "checking" });

  try {
    // A read started before the payment committed must not answer for it, nor
    // overwrite this one later. Not `fetchQuery`: it can join that cancelled
    // read and resolve with its reverted (old) data.
    await queryClient.cancelQueries({ queryKey: saleDetailKey, exact: true });
    let sale = await getSaleById(saleId);
    queryClient.setQueryData(saleDetailKey, sale);

    const remainingSettleMilliseconds =
      failedAtMilliseconds + UNCERTAIN_PAYMENT_SETTLE_MILLISECONDS - Date.now();

    if (!isAttemptSaved(sale, attempt) && remainingSettleMilliseconds > 0) {
      // Too early to say it is missing: read once more when it no longer can
      // show up (stays «checking», so sending again stays locked).
      await waitMilliseconds(remainingSettleMilliseconds);
      await queryClient.cancelQueries({ queryKey: saleDetailKey, exact: true });
      sale = await getSaleById(saleId);
      queryClient.setQueryData(saleDetailKey, sale);
    }

    if (!isAttemptSaved(sale, attempt)) {
      store.setRecord(saleId, { attempt, status: "not-registered" });
      return;
    }

    store.setRecord(saleId, null);
    // Saved: its key is spent. A later payment of the same amount is new.
    forgetPaymentIdempotencyKey(saleId);
    toast.success("Abono registrado", {
      description: `El servidor sí guardó el abono de ${formatCurrency(attempt.amount)}.`,
    });
    store.notifyRegistered(saleId);
  } catch {
    store.setRecord(saleId, { attempt, status: "check-failed" });
  }
}
