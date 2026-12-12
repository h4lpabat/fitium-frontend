import type { StoredCreateSaleRequest } from "../api/create-sale.api";
import { saleAttemptRecordSchema } from "./sale-attempt-schema";

/** What was sent, and which sales matched its filters just before sending. */
export type SaleAttempt = {
  /**
   * `Idempotency-Key` of this charge: every re-send of the same attempt uses
   * it, so a server that supports it returns the sale already registered.
   */
  idempotencyKey: string;
  /** May be paid by CARD when it was stored before card was withdrawn. */
  request: StoredCreateSaleRequest;
  /** Ids of the sales the reconciliation filters returned before sending. */
  knownSaleIds: readonly string[];
  /** Who sends it (`null` if unknown). */
  userId: string | null;
  /** `Date.now()` when it was sent. */
  sentAtMilliseconds: number;
  /** Bogota calendar day when it was sent (`YYYY-MM-DD`). */
  calendarDay: string;
  /** Cart that was sent: only that one is emptied once the sale is saved. */
  draftId?: string | null;
  /** The server answered 2xx (unreadable): the sale exists for sure. */
  isAcknowledged?: boolean;
  /**
   * `Date.now()` when the answer failed (or the page that sent it was
   * reloaded): the settle window counts from here.
   */
  failedAtMilliseconds?: number;
};

/**
 * Sale whose outcome is unknown, missing or found:
 * - `sending`: the request is on its way;
 * - `checking`: no usable answer; the day's sales are being read;
 * - `check-failed`: that read failed (selling again stays locked);
 * - `not-registered`: the read proved it was not saved;
 * - `registered`: it was saved (found, or a malformed 2xx with its id);
 * - `registered-unconfirmed`: the server said it saved it (unreadable 2xx)
 *   but it could not be found: it is never offered again as «not saved».
 */
export type SaleAttemptStatus =
  | "sending"
  | "checking"
  | "check-failed"
  | "not-registered"
  | "registered"
  | "registered-unconfirmed";

export type SaleAttemptRecord =
  | {
      status: Exclude<SaleAttemptStatus, "registered">;
      attempt: SaleAttempt;
    }
  | { status: "registered"; attempt: SaleAttempt; saleId: string };

export const SALE_ATTEMPT_STORAGE_KEY = "fitium:sale-attempt";

/**
 * The one pending sale of this tab. It is kept in `sessionStorage`, next to
 * the cart draft, so a reload (F5 on a stuck «Registrando…») neither drops
 * the lock nor brings the cart back unlocked. Known limit: `sessionStorage`
 * is per tab, so another tab of the same browser neither sees this lock nor
 * shares its key (each tab makes its own). Charging the same sale from two
 * tabs is not prevented here.
 */
class SaleAttemptStore {
  private readonly listeners = new Set<() => void>();
  /** Keys of the attempts sent or resumed by this page load. */
  private liveKeys = new Set<string>();
  private cachedRaw: string | null = null;
  private cachedRecord: SaleAttemptRecord | undefined;

  getRecord(): SaleAttemptRecord | undefined {
    const raw = sessionStorage.getItem(SALE_ATTEMPT_STORAGE_KEY);

    if (raw !== this.cachedRaw) {
      this.cachedRaw = raw;
      this.cachedRecord = parseStoredRecord(raw);
    }

    return this.cachedRecord;
  }

  setRecord(record: SaleAttemptRecord | null) {
    if (record) {
      this.liveKeys.add(record.attempt.idempotencyKey);
      sessionStorage.setItem(SALE_ATTEMPT_STORAGE_KEY, JSON.stringify(record));
    } else {
      sessionStorage.removeItem(SALE_ATTEMPT_STORAGE_KEY);
    }

    for (const listener of [...this.listeners]) {
      listener();
    }
  }

  /**
   * The attempt a previous page load left `sending` or `checking` (its
   * check died with the page), handed over once so it is resumed once.
   */
  takeOrphanedAttempt(): SaleAttempt | null {
    const record = this.getRecord();

    if (
      !record ||
      (record.status !== "sending" && record.status !== "checking") ||
      this.liveKeys.has(record.attempt.idempotencyKey)
    ) {
      return null;
    }

    this.liveKeys.add(record.attempt.idempotencyKey);
    return record.attempt;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);

    return () => {
      this.listeners.delete(listener);
    };
  }

  forgetPageLoad() {
    this.liveKeys = new Set();
  }
}

function parseStoredRecord(raw: string | null): SaleAttemptRecord | undefined {
  if (raw === null) {
    return undefined;
  }

  try {
    const parsed = saleAttemptRecordSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}

const saleAttemptStore = new SaleAttemptStore();

export function getSaleAttemptStore(): SaleAttemptStore {
  return saleAttemptStore;
}

/** Tests: behave as a new page load (what a reload of the tab does). */
export function simulateSaleAttemptPageReload() {
  saleAttemptStore.forgetPageLoad();
}

/** Statuses during which selling again could duplicate the sale. */
export function isSaleAttemptLocking(status: SaleAttemptStatus | undefined): boolean {
  return status === "sending" || status === "checking" || status === "check-failed";
}

/** Key of the create mutation (`useIsMutating` survives navigation). */
export const CREATE_SALE_MUTATION_KEY = ["sales", "create"] as const;
