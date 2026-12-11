import { useIsMutating, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useSyncExternalStore } from "react";
import { useNavigate } from "react-router-dom";

import { checkUncertainPayment } from "./check-uncertain-payment";
import { forgetPaymentIdempotencyKey } from "./payment-idempotency-keys";
import {
  getPaymentAttemptStore,
  getRegisterPaymentMutationKey,
  isPaymentAttemptLocking,
  type PaymentAttempt,
  type PaymentAttemptRecord,
} from "./payment-attempt-store";

export type { PaymentAttempt } from "./payment-attempt-store";

/** An attempt as the form describes it; the send time is stamped here. */
export type NewPaymentAttempt = Omit<PaymentAttempt, "sentAtMilliseconds">;

export type ReconciliationStatus =
  | "idle"
  | "sending"
  | "checking"
  | "check-failed"
  | "not-registered";

export type UncertainPaymentReconciliation = {
  status: ReconciliationStatus;
  /** `true` while sending again could duplicate the payment. */
  isSubmitLocked: boolean;
  isCheckingAgain: boolean;
  /** Keeps the attempt (payments known before sending) right before sending. */
  startAttempt: (attempt: NewPaymentAttempt) => void;
  checkAgain: () => void;
  /** Forgets a "does not appear" answer (the user edits the payment). */
  forgetNotRegistered: () => void;
};

/** Pending attempt of a sale's payment, shared by every screen. */
export function usePaymentAttemptRecord(
  saleId: string,
): PaymentAttemptRecord | undefined {
  const store = getPaymentAttemptStore(useQueryClient());

  return useSyncExternalStore(
    (listener) => store.subscribe(listener),
    () => store.getRecord(saleId),
  );
}

/** `true` while a payment to the sale is being sent or its outcome is unknown. */
export function useIsPaymentInProgress(saleId: string): boolean {
  const record = usePaymentAttemptRecord(saleId);
  const sendingCount = useIsMutating({
    mutationKey: getRegisterPaymentMutationKey(saleId),
  });

  return sendingCount > 0 || isPaymentAttemptLocking(record?.status);
}

/**
 * After an uncertain result (timeout, connection lost or gateway error once
 * the payment was sent) the backend may have saved it. A server with
 * idempotency keys answers a re-send of the same attempt with that payment;
 * an older one would save it twice, so the sale is read again first. The
 * attempt lives outside this page (see `payment-attempt-store`): while it is
 * sent or checked, submitting stays locked, also after leaving and coming
 * back. A payment found saved opens the sale detail (same as a success).
 * Once the outcome is settled the attempt's key is spent: leaving or editing
 * after «does not appear» makes the next payment a new one.
 */
export function useUncertainPaymentReconciliation(
  saleId: string,
): UncertainPaymentReconciliation {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const store = getPaymentAttemptStore(queryClient);
  const record = usePaymentAttemptRecord(saleId);
  const isPaymentInProgress = useIsPaymentInProgress(saleId);

  useEffect(() => {
    store.setRegisteredHandler(saleId, () => {
      navigate(`/ventas/${encodeURIComponent(saleId)}`, { replace: true });
    });
    return () => {
      store.setRegisteredHandler(saleId, null);
      // Leaving after seeing «does not appear» closes that answer: it must not
      // greet every later visit. An unknown outcome is kept (it still locks).
      if (store.getRecord(saleId)?.status === "not-registered") {
        store.setRecord(saleId, null);
        forgetPaymentIdempotencyKey(saleId);
      }
    };
  }, [store, saleId, navigate]);

  const forgetNotRegistered = useCallback(() => {
    if (store.getRecord(saleId)?.status === "not-registered") {
      store.setRecord(saleId, null);
      forgetPaymentIdempotencyKey(saleId);
    }
  }, [store, saleId]);

  const status: ReconciliationStatus =
    record?.status ?? (isPaymentInProgress ? "sending" : "idle");

  return {
    status,
    isSubmitLocked: isPaymentInProgress,
    isCheckingAgain: status === "checking",
    startAttempt: (newAttempt) => {
      store.setRecord(saleId, {
        attempt: { ...newAttempt, sentAtMilliseconds: Date.now() },
        status: "sending",
      });
    },
    checkAgain: () => {
      if (record?.status === "check-failed") {
        void checkUncertainPayment(queryClient, saleId, record.attempt);
      }
    },
    forgetNotRegistered,
  };
}
