import { useIsMutating, useQueryClient } from "@tanstack/react-query";
import { useCallback, useSyncExternalStore } from "react";

import { checkUncertainSale } from "./check-uncertain-sale";
import {
  CREATE_SALE_MUTATION_KEY,
  getSaleAttemptStore,
  isSaleAttemptLocking,
  type SaleAttemptStatus,
} from "./sale-attempt-store";

export type SaleAttemptState = {
  status: "idle" | SaleAttemptStatus;
  /** `true` while selling again could duplicate the pending sale. */
  isSubmitLocked: boolean;
  /** Sale found registered after an uncertain answer, if any. */
  registeredSaleId: string | null;
  /** Reads the sales again after a failed check. */
  checkAgain: () => void;
  /** Forgets a settled answer («not registered» or «registered»). */
  dismiss: () => void;
  /** Forgets only a «not registered» answer (the user edits the sale). */
  forgetNotRegistered: () => void;
};

/**
 * Pending sale of the session, shared by the new sale and charge screens:
 * the lock survives navigation (it lives in the QueryClient) and is forgotten
 * on logout or login (`queryClient.clear()`).
 */
export function useSaleAttempt(): SaleAttemptState {
  const queryClient = useQueryClient();
  const store = getSaleAttemptStore(queryClient);
  const record = useSyncExternalStore(
    (listener) => store.subscribe(listener),
    () => store.getRecord(),
  );
  const sendingCount = useIsMutating({ mutationKey: CREATE_SALE_MUTATION_KEY });

  const checkAgain = useCallback(() => {
    const currentRecord = store.getRecord();

    if (currentRecord?.status === "check-failed") {
      void checkUncertainSale(queryClient, currentRecord.attempt);
    }
  }, [queryClient, store]);

  const dismiss = useCallback(() => {
    const currentStatus = store.getRecord()?.status;

    if (currentStatus === "not-registered" || currentStatus === "registered") {
      store.setRecord(null);
    }
  }, [store]);

  const forgetNotRegistered = useCallback(() => {
    if (store.getRecord()?.status === "not-registered") {
      store.setRecord(null);
    }
  }, [store]);

  const isSending = sendingCount > 0;

  return {
    status: record?.status ?? (isSending ? "sending" : "idle"),
    isSubmitLocked: isSending || isSaleAttemptLocking(record?.status),
    registeredSaleId: record?.status === "registered" ? record.saleId : null,
    checkAgain,
    dismiss,
    forgetNotRegistered,
  };
}
