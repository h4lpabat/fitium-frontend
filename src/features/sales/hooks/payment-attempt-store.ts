import type { QueryClient } from "@tanstack/react-query";

import type { PaymentMethod } from "../api/register-payment-response";

/** What was sent, and which payments the sale had just before sending it. */
export type PaymentAttempt = {
  knownPaymentIds: readonly string[];
  amount: number;
  method: PaymentMethod;
  /** Who sends it (`null` if unknown) and the open register it goes into. */
  userId: string | null;
  cashRegisterId: string;
  /** `Date.now()` when it was sent: the server may commit until well after. */
  sentAtMilliseconds: number;
};

/**
 * Payment whose outcome is still unknown, or known to be missing:
 * - `sending`: the request is on its way;
 * - `checking`: no answer came back; the sale is being read again;
 * - `check-failed`: that read failed (sending again stays locked);
 * - `not-registered`: the read proved it was not saved.
 */
export type PaymentAttemptStatus =
  | "sending"
  | "checking"
  | "check-failed"
  | "not-registered";

export type PaymentAttemptRecord = {
  attempt: PaymentAttempt;
  status: PaymentAttemptStatus;
};

type RegisteredHandler = () => void;

/**
 * Attempts by sale id. Lives outside the pages (one per QueryClient, like the
 * mutation cache), so leaving the payment screen and coming back keeps the
 * lock and resumes the check instead of offering a fresh form.
 */
class PaymentAttemptStore {
  private readonly recordsBySaleId = new Map<string, PaymentAttemptRecord>();
  private readonly listeners = new Set<() => void>();
  private readonly registeredHandlersBySaleId = new Map<string, RegisteredHandler>();

  getRecord(saleId: string): PaymentAttemptRecord | undefined {
    return this.recordsBySaleId.get(saleId);
  }

  setRecord(saleId: string, record: PaymentAttemptRecord | null) {
    if (record) {
      this.recordsBySaleId.set(saleId, record);
    } else {
      this.recordsBySaleId.delete(saleId);
    }
    for (const listener of this.listeners) {
      listener();
    }
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** The open payment screen of the sale: told when the check finds it saved. */
  setRegisteredHandler(saleId: string, handler: RegisteredHandler | null) {
    if (handler) {
      this.registeredHandlersBySaleId.set(saleId, handler);
    } else {
      this.registeredHandlersBySaleId.delete(saleId);
    }
  }

  notifyRegistered(saleId: string) {
    this.registeredHandlersBySaleId.get(saleId)?.();
  }
}

const storesByQueryClient = new WeakMap<QueryClient, PaymentAttemptStore>();

export function getPaymentAttemptStore(queryClient: QueryClient): PaymentAttemptStore {
  let store = storesByQueryClient.get(queryClient);

  if (!store) {
    store = new PaymentAttemptStore();
    storesByQueryClient.set(queryClient, store);
  }

  return store;
}

/** Statuses during which sending the payment again could duplicate it. */
export function isPaymentAttemptLocking(
  status: PaymentAttemptStatus | undefined,
): boolean {
  return status === "sending" || status === "checking" || status === "check-failed";
}

/** Mutation key of a payment to one sale (`useIsMutating` survives navigation). */
export function getRegisterPaymentMutationKey(saleId: string) {
  return ["sales", "register-payment", saleId] as const;
}
