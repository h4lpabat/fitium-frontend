import type { QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { resetSaleDraftIfSent } from "../store/sale-draft-store";
import { findAttemptSaleId } from "./find-attempt-sale";
import {
  getSaleAttemptStore,
  type SaleAttempt,
  type SaleAttemptRecord,
} from "./sale-attempt-store";
import { SALE_AFFECTED_KEYS } from "./sale-affected-keys";

export { getSaleAttemptListFilters, readKnownSaleIds } from "./find-attempt-sale";

/**
 * How long after the answer failed a missing sale can still show up: the
 * backend transaction waits up to 5 s for a connection and runs up to 10 s
 * (`unit-of-work.ts`), and the request may reach it late (slow network,
 * proxy). Counted from the failure, not from sending: only after this the
 * answer «it is not there» is final.
 */
export const UNCERTAIN_SALE_SETTLE_MILLISECONDS = 30_000;

function waitMilliseconds(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

/**
 * Reads the day's sales after an uncertain sale and records the outcome in
 * the attempt store. It does not depend on any screen being open: the charge
 * and new sale screens show its result whenever they are opened.
 */
export async function checkUncertainSale(
  queryClient: QueryClient,
  uncheckedAttempt: SaleAttempt,
): Promise<void> {
  // A check again after a failed read keeps the first failure time.
  const failedAtMilliseconds = uncheckedAttempt.failedAtMilliseconds ?? Date.now();
  const attempt: SaleAttempt = { ...uncheckedAttempt, failedAtMilliseconds };
  const store = getSaleAttemptStore();
  store.setRecord({ status: "checking", attempt });

  /**
   * Writes the outcome only if the stored attempt is still this one: after a
   * logout and another user's login, or a newer sale, it is not ours.
   */
  function isStillCurrentAttempt(): boolean {
    return store.getRecord()?.attempt.idempotencyKey === attempt.idempotencyKey;
  }

  function settle(record: SaleAttemptRecord): boolean {
    if (!isStillCurrentAttempt()) {
      return false;
    }
    store.setRecord(record);
    return true;
  }

  try {
    let saleId = await findAttemptSaleId(attempt);
    const remainingSettleMilliseconds =
      failedAtMilliseconds + UNCERTAIN_SALE_SETTLE_MILLISECONDS - Date.now();

    // After a 2xx it is already saved: no need to wait for it to show up.
    if (
      saleId === null &&
      !attempt.isAcknowledged &&
      remainingSettleMilliseconds > 0 &&
      isStillCurrentAttempt()
    ) {
      // Too early to say it is missing: read once more when it no longer can
      // show up (stays «checking», so selling again stays locked).
      await waitMilliseconds(remainingSettleMilliseconds);
      saleId = await findAttemptSaleId(attempt);
    }

    if (saleId === null) {
      settle({
        status: attempt.isAcknowledged ? "registered-unconfirmed" : "not-registered",
        attempt,
      });
      return;
    }

    if (!settle({ status: "registered", attempt, saleId })) {
      return;
    }
    resetSaleDraftIfSent(attempt.draftId);
    for (const queryKey of SALE_AFFECTED_KEYS) {
      void queryClient.invalidateQueries({ queryKey });
    }
    toast.success("Venta registrada", {
      description: "El servidor sí guardó la venta. No la vuelvas a registrar.",
    });
  } catch {
    settle({ status: "check-failed", attempt });
  }
}
