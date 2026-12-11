import type { QueryClient } from "@tanstack/react-query";

import type { PaymentMethod } from "../api/register-payment-response";

/** What was sent, and which payments the sale had just before sending it. */
export type PaymentAttempt = {
  knownPaymentIds: readonly string[];
  amount: number;
  method: PaymentMethod;
  /** Who sends it (`null` if unknown). */
  userId: string | null;
  /** `Date.now()` when it was sent: the server may commit until well after. */
  sentAtMilliseconds: number;
  /** `Date.now()` at the first check (the failure): checking again keeps it. */
  failedAtMilliseconds?: number;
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
 * Root of the attempt records in the query cache. Not under `["sales"]`, so
 * invalidating sales never touches them. They are client state, kept there
 * only so `queryClient.clear()` (logout and login) forgets them too.
 */
const PAYMENT_ATTEMPTS_ROOT_KEY = ["payment-attempts"] as const;

function getPaymentAttemptKey(saleId: string) {
  return [...PAYMENT_ATTEMPTS_ROOT_KEY, saleId] as const;
}

/**
 * Attempts by sale id. Lives outside the pages, inside the QueryClient, so
 * leaving the payment screen and coming back keeps the lock and resumes the
 * check instead of offering a fresh form, while a new session starts clean.
 */
class PaymentAttemptStore {
  private readonly registeredHandlersBySaleId = new Map<string, RegisteredHandler>();
  private readonly queryClient: QueryClient;

  constructor(queryClient: QueryClient) {
    this.queryClient = queryClient;
    // No query function and never garbage collected while the session lasts.
    queryClient.setQueryDefaults(PAYMENT_ATTEMPTS_ROOT_KEY, {
      gcTime: Number.POSITIVE_INFINITY,
      staleTime: Number.POSITIVE_INFINITY,
    });
  }

  getRecord(saleId: string): PaymentAttemptRecord | undefined {
    return this.queryClient.getQueryData<PaymentAttemptRecord>(
      getPaymentAttemptKey(saleId),
    );
  }

  setRecord(saleId: string, record: PaymentAttemptRecord | null) {
    if (record) {
      this.queryClient.setQueryData(getPaymentAttemptKey(saleId), record);
    } else {
      this.queryClient.removeQueries({
        queryKey: getPaymentAttemptKey(saleId),
        exact: true,
      });
    }
  }

  /** Any change of an attempt, including the whole cache being cleared. */
  subscribe(listener: () => void): () => void {
    return this.queryClient.getQueryCache().subscribe((cacheEvent) => {
      if (cacheEvent.query.queryKey[0] === PAYMENT_ATTEMPTS_ROOT_KEY[0]) {
        listener();
      }
    });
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
    store = new PaymentAttemptStore(queryClient);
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
