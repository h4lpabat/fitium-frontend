import type { QueryClient } from "@tanstack/react-query";

import type { CreateSaleRequest } from "../api/create-sale.api";

/** What was sent, and which sales matched its filters just before sending. */
export type SaleAttempt = {
  request: CreateSaleRequest;
  /** Ids of the sales the reconciliation filters returned before sending. */
  knownSaleIds: readonly string[];
  /** Who sends it (`null` if unknown). */
  userId: string | null;
  /** `Date.now()` when it was sent: the server may commit until well after. */
  sentAtMilliseconds: number;
  /** Bogota calendar day when it was sent (`YYYY-MM-DD`). */
  calendarDay: string;
};

/**
 * Sale whose outcome is unknown, missing or found:
 * - `sending`: the request is on its way;
 * - `checking`: no usable answer; the day's sales are being read;
 * - `check-failed`: that read failed (selling again stays locked);
 * - `not-registered`: the read proved it was not saved;
 * - `registered`: it was saved (found, or a malformed 2xx with its id).
 */
export type SaleAttemptStatus =
  | "sending"
  | "checking"
  | "check-failed"
  | "not-registered"
  | "registered";

export type SaleAttemptRecord =
  | {
      status: Exclude<SaleAttemptStatus, "registered">;
      attempt: SaleAttempt;
    }
  | { status: "registered"; attempt: SaleAttempt; saleId: string };

/**
 * Key of the record in the query cache. Not under `["sales"]`, so
 * invalidating sales never touches it. It is client state, kept there only so
 * `queryClient.clear()` (logout and login) forgets it too.
 */
const SALE_ATTEMPT_KEY = ["sale-attempts", "current"] as const;

/**
 * The one pending sale of this session. It lives in the QueryClient, outside
 * the pages, so leaving the charge screen keeps the lock and the check goes
 * on; a new session starts clean.
 */
class SaleAttemptStore {
  private readonly queryClient: QueryClient;

  constructor(queryClient: QueryClient) {
    this.queryClient = queryClient;
    // No query function and never garbage collected while the session lasts.
    queryClient.setQueryDefaults(SALE_ATTEMPT_KEY, {
      gcTime: Number.POSITIVE_INFINITY,
      staleTime: Number.POSITIVE_INFINITY,
    });
  }

  getRecord(): SaleAttemptRecord | undefined {
    return this.queryClient.getQueryData<SaleAttemptRecord>(SALE_ATTEMPT_KEY);
  }

  setRecord(record: SaleAttemptRecord | null) {
    if (record) {
      this.queryClient.setQueryData(SALE_ATTEMPT_KEY, record);
    } else {
      this.queryClient.removeQueries({ queryKey: SALE_ATTEMPT_KEY, exact: true });
    }
  }

  /** Any change of the record, including the whole cache being cleared. */
  subscribe(listener: () => void): () => void {
    return this.queryClient.getQueryCache().subscribe((cacheEvent) => {
      if (cacheEvent.query.queryKey[0] === SALE_ATTEMPT_KEY[0]) {
        listener();
      }
    });
  }
}

const storesByQueryClient = new WeakMap<QueryClient, SaleAttemptStore>();

export function getSaleAttemptStore(queryClient: QueryClient): SaleAttemptStore {
  let store = storesByQueryClient.get(queryClient);

  if (!store) {
    store = new SaleAttemptStore(queryClient);
    storesByQueryClient.set(queryClient, store);
  }

  return store;
}

/** Statuses during which selling again could duplicate the sale. */
export function isSaleAttemptLocking(status: SaleAttemptStatus | undefined): boolean {
  return status === "sending" || status === "checking" || status === "check-failed";
}

/** Key of the create mutation (`useIsMutating` survives navigation). */
export const CREATE_SALE_MUTATION_KEY = ["sales", "create"] as const;
