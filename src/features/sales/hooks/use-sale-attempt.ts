import { useIsMutating, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useSyncExternalStore } from "react";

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
  /** Forgets a settled answer («not registered» or either «registered»). */
  dismiss: () => void;
  /** Forgets only a «not registered» answer (the user edits the sale). */
  forgetNotRegistered: () => void;
};

/**
 * Pending sale of the tab, shared by the new sale and charge screens: the
 * lock survives navigation and reloads (it is kept in `sessionStorage`). A
 * sale a previous page load left unsettled is checked again here, and
 * leaving the page while the outcome is unknown asks for confirmation.
 */
export function useSaleAttempt(): SaleAttemptState {
  const queryClient = useQueryClient();
  const store = getSaleAttemptStore();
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

    if (
      currentStatus === "not-registered" ||
      currentStatus === "registered" ||
      currentStatus === "registered-unconfirmed"
    ) {
      store.setRecord(null);
    }
  }, [store]);

  const forgetNotRegistered = useCallback(() => {
    if (store.getRecord()?.status === "not-registered") {
      store.setRecord(null);
    }
  }, [store]);

  const isSending = sendingCount > 0;
  const isSubmitLocked = isSending || isSaleAttemptLocking(record?.status);

  useEffect(() => {
    // The page that sent it is gone (reload): its check died with it.
    const orphanedAttempt = store.takeOrphanedAttempt();

    if (orphanedAttempt) {
      void checkUncertainSale(queryClient, orphanedAttempt);
    }
  }, [queryClient, store]);

  useEffect(() => {
    if (!isSubmitLocked) {
      return;
    }

    function handleWindowBeforeUnload(unloadEvent: BeforeUnloadEvent) {
      // The browser shows its own «leave the page?» dialog.
      unloadEvent.preventDefault();
    }

    window.addEventListener("beforeunload", handleWindowBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleWindowBeforeUnload);
  }, [isSubmitLocked]);

  return {
    status: record?.status ?? (isSending ? "sending" : "idle"),
    isSubmitLocked,
    registeredSaleId: record?.status === "registered" ? record.saleId : null,
    checkAgain,
    dismiss,
    forgetNotRegistered,
  };
}
