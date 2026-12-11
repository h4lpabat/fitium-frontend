import { useAuthStore } from "@/features/auth";

import { getSaleAttemptStore } from "../hooks/sale-attempt-store";
import { resetSaleDraft, useSaleDraftStore } from "./sale-draft-store";

/** Drops the cart and pending sale another user left in this tab. */
function discardOtherUsersSaleState(userId: string | null) {
  if (userId === null) {
    return;
  }

  const draft = useSaleDraftStore.getState();
  if (draft.lines.length > 0 && draft.ownerUserId !== userId) {
    resetSaleDraft();
  }

  const attemptStore = getSaleAttemptStore();
  const attemptUserId = attemptStore.getRecord()?.attempt.userId;
  if (attemptUserId && attemptUserId !== userId) {
    attemptStore.setRecord(null);
  }
}

/**
 * Keeps the sale draft (and the pending sale) with the user who made them,
 * without the auth feature knowing about sales:
 * - a voluntary logout empties the cart; the lock of an unsettled sale stays
 *   until it is checked (it only blocks charging that same sale again);
 * - an expired session that the same user renews keeps both;
 * - a different user never sees the previous user's cart or lock.
 * Returns the function that stops it.
 */
export function registerSaleSessionGuard(): () => void {
  discardOtherUsersSaleState(useAuthStore.getState().user?.id ?? null);

  return useAuthStore.subscribe((authState, previousAuthState) => {
    const userId = authState.user?.id ?? null;

    if (userId === (previousAuthState.user?.id ?? null)) {
      return;
    }

    if (userId === null) {
      if (authState.endReason !== "expired") {
        resetSaleDraft();
      }
      return;
    }

    discardOtherUsersSaleState(userId);
  });
}
