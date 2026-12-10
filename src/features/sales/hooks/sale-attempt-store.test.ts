import { describe, expect, it, vi } from "vitest";

import { createTestQueryClient } from "@/shared/test/render";

import { OPEN_REGISTER_ID } from "../test/create-sale-fixtures";
import {
  getSaleAttemptStore,
  isSaleAttemptLocking,
  type SaleAttemptRecord,
} from "./sale-attempt-store";

const checkingRecord: SaleAttemptRecord = {
  status: "checking",
  attempt: {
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

describe("sale attempt store", () => {
  it("keeps the pending sale attempt and tells its subscribers", () => {
    const store = getSaleAttemptStore(createTestQueryClient());
    const listener = vi.fn();
    store.subscribe(listener);

    store.setRecord(checkingRecord);

    expect(store.getRecord()).toEqual(checkingRecord);
    expect(listener).toHaveBeenCalled();
  });

  it("is forgotten when the session's data is cleared (logout and login)", () => {
    const queryClient = createTestQueryClient();
    getSaleAttemptStore(queryClient).setRecord(checkingRecord);

    queryClient.clear();

    expect(getSaleAttemptStore(queryClient).getRecord()).toBeUndefined();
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
