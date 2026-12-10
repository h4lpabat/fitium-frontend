import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { queryKeys } from "@/shared/api/query-keys";
import { formatCurrency } from "@/shared/utils/format";

import type { PaymentMethod } from "../api/register-payment-response";
import { getSaleById } from "../api/sale.api";

/** What was sent, and which payments the sale had just before sending it. */
export type PaymentAttempt = {
  knownPaymentIds: readonly string[];
  amount: number;
  method: PaymentMethod;
};

type ReconciliationState =
  | { status: "idle" }
  | { status: "checking"; attempt: PaymentAttempt }
  | { status: "check-failed"; attempt: PaymentAttempt }
  | { status: "not-registered" }
  | { status: "registered" };

export type ReconciliationStatus = ReconciliationState["status"];

export type UncertainPaymentReconciliation = {
  status: ReconciliationStatus;
  /** `true` while sending again could duplicate the payment. */
  isSubmitLocked: boolean;
  isCheckingAgain: boolean;
  startReconciliation: (attempt: PaymentAttempt) => void;
  checkAgain: () => void;
  /** Forgets a "not registered" answer before a new attempt. */
  resetReconciliation: () => void;
};

const LOCKED_STATUSES: ReadonlySet<ReconciliationStatus> = new Set([
  "checking",
  "check-failed",
  "registered",
]);

/**
 * After an uncertain result (timeout or connection lost once the payment was
 * sent) the backend may have saved it, and it has no idempotency key. Submit
 * stays locked until the sale is read again from the server: a new payment
 * with the same amount and method means it was saved (same path as success);
 * otherwise sending again is allowed. A failed read keeps it locked.
 */
export function useUncertainPaymentReconciliation(
  saleId: string | undefined,
): UncertainPaymentReconciliation {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [reconciliation, setReconciliation] = useState<ReconciliationState>({
    status: "idle",
  });

  async function reconcile(attempt: PaymentAttempt) {
    if (!saleId) {
      return;
    }

    setReconciliation({ status: "checking", attempt });
    const saleDetailKey = queryKeys.sales.detail(saleId);

    try {
      // A read started before the payment committed must not answer for it.
      await queryClient.cancelQueries({ queryKey: saleDetailKey, exact: true });
      const sale = await queryClient.fetchQuery({
        queryKey: saleDetailKey,
        queryFn: ({ signal }) => getSaleById(saleId, signal),
        staleTime: 0,
        retry: false,
      });
      const isPaymentSaved = sale.payments.some(
        (payment) =>
          !attempt.knownPaymentIds.includes(payment.id) &&
          payment.amount === attempt.amount &&
          payment.method === attempt.method,
      );

      if (!isPaymentSaved) {
        setReconciliation({ status: "not-registered" });
        return;
      }

      setReconciliation({ status: "registered" });
      toast.success("Abono registrado", {
        description: `El servidor sí guardó el abono de ${formatCurrency(attempt.amount)}.`,
      });
      navigate(`/ventas/${encodeURIComponent(saleId)}`, { replace: true });
    } catch {
      setReconciliation({ status: "check-failed", attempt });
    }
  }

  return {
    status: reconciliation.status,
    isSubmitLocked: LOCKED_STATUSES.has(reconciliation.status),
    isCheckingAgain: reconciliation.status === "checking",
    startReconciliation: (attempt) => void reconcile(attempt),
    checkAgain: () => {
      if (reconciliation.status === "check-failed") {
        void reconcile(reconciliation.attempt);
      }
    },
    resetReconciliation: () => setReconciliation({ status: "idle" }),
  };
}
