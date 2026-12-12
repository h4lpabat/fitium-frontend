import { beforeEach, describe, expect, it, vi } from "vitest";

import { OPEN_REGISTER_ID } from "../test/create-sale-fixtures";
import {
  SALE_ATTEMPT_STORAGE_KEY,
  getSaleAttemptStore,
  isSaleAttemptLocking,
  simulateSaleAttemptPageReload,
  type SaleAttemptRecord,
} from "./sale-attempt-store";

const checkingRecord: SaleAttemptRecord = {
  status: "checking",
  attempt: {
    idempotencyKey: "5d1f7c2e-8b3a-4f6d-9e0c-1a2b3c4d5e6f",
    request: {
      paymentType: "CASH",
      body: { cashRegisterId: OPEN_REGISTER_ID, items: [], paymentMethod: "CASH" },
    },
    knownSaleIds: [],
    userId: "user-1",
    sentAtMilliseconds: 0,
    calendarDay: "2026-12-09",
  },
};

beforeEach(() => {
  sessionStorage.clear();
  simulateSaleAttemptPageReload();
});

describe("sale attempt store", () => {
  it("keeps the pending sale attempt and tells its subscribers", () => {
    const store = getSaleAttemptStore();
    const listener = vi.fn();
    store.subscribe(listener);

    store.setRecord(checkingRecord);

    expect(store.getRecord()).toEqual(checkingRecord);
    expect(listener).toHaveBeenCalled();
  });

  it("survives a reload of the tab (kept in sessionStorage with its key)", () => {
    getSaleAttemptStore().setRecord(checkingRecord);

    simulateSaleAttemptPageReload();

    expect(getSaleAttemptStore().getRecord()).toEqual(checkingRecord);
    expect(sessionStorage.getItem(SALE_ATTEMPT_STORAGE_KEY)).toContain(
      checkingRecord.attempt.idempotencyKey,
    );
  });

  it("still reads a stored attempt paid by card (saved before card was withdrawn)", () => {
    const cardRecord: SaleAttemptRecord = {
      ...checkingRecord,
      attempt: {
        ...checkingRecord.attempt,
        request: {
          paymentType: "CASH",
          body: { cashRegisterId: OPEN_REGISTER_ID, items: [], paymentMethod: "CARD" },
        },
      },
    };
    getSaleAttemptStore().setRecord(cardRecord);

    simulateSaleAttemptPageReload();

    expect(getSaleAttemptStore().getRecord()).toEqual(cardRecord);
  });

  it("ignores a damaged stored attempt", () => {
    sessionStorage.setItem(SALE_ATTEMPT_STORAGE_KEY, JSON.stringify({ status: "checking" }));

    expect(getSaleAttemptStore().getRecord()).toBeUndefined();
  });

  it("hands over once an attempt left unsettled by a previous page load, never one of this page", () => {
    const store = getSaleAttemptStore();
    store.setRecord(checkingRecord);
    expect(store.takeOrphanedAttempt()).toBeNull();

    simulateSaleAttemptPageReload();

    expect(getSaleAttemptStore().takeOrphanedAttempt()).toEqual(checkingRecord.attempt);
    expect(getSaleAttemptStore().takeOrphanedAttempt()).toBeNull();
  });

  it("forgets the attempt when cleared", () => {
    const store = getSaleAttemptStore();
    store.setRecord(checkingRecord);

    store.setRecord(null);

    expect(store.getRecord()).toBeUndefined();
    expect(sessionStorage.getItem(SALE_ATTEMPT_STORAGE_KEY)).toBeNull();
  });

  it("locks a new sale only while its outcome is unknown", () => {
    expect(isSaleAttemptLocking("sending")).toBe(true);
    expect(isSaleAttemptLocking("checking")).toBe(true);
    expect(isSaleAttemptLocking("check-failed")).toBe(true);
    expect(isSaleAttemptLocking("not-registered")).toBe(false);
    expect(isSaleAttemptLocking("registered")).toBe(false);
    expect(isSaleAttemptLocking(undefined)).toBe(false);
  });
});
