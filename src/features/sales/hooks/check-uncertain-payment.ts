import type { QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { queryKeys } from "@/shared/api/query-keys";
import { formatCurrency } from "@/shared/utils/format";

import type { SaleDetailOutput } from "../api/sale-response";
import { getSaleById } from "../api/sale.api";
import { getPaymentAttemptStore, type PaymentAttempt } from "./payment-attempt-store";

function isAttemptSaved(sale: SaleDetailOutput, attempt: PaymentAttempt): boolean {
  return sale.payments.some(
    (payment) =>
      !attempt.knownPaymentIds.includes(payment.id) &&
      payment.amount === attempt.amount &&
      payment.method === attempt.method,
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
  attempt: PaymentAttempt,
): Promise<void> {
  const store = getPaymentAttemptStore(queryClient);
  const saleDetailKey = queryKeys.sales.detail(saleId);
  store.setRecord(saleId, { attempt, status: "checking" });

  try {
    // A read started before the payment committed must not answer for it, nor
    // overwrite this one later. Not `fetchQuery`: it can join that cancelled
    // read and resolve with its reverted (old) data.
    await queryClient.cancelQueries({ queryKey: saleDetailKey, exact: true });
    const sale = await getSaleById(saleId);
    queryClient.setQueryData(saleDetailKey, sale);

    if (!isAttemptSaved(sale, attempt)) {
      store.setRecord(saleId, { attempt, status: "not-registered" });
      return;
    }

    store.setRecord(saleId, null);
    toast.success("Abono registrado", {
      description: `El servidor sí guardó el abono de ${formatCurrency(attempt.amount)}.`,
    });
    store.notifyRegistered(saleId);
  } catch {
    store.setRecord(saleId, { attempt, status: "check-failed" });
  }
}
