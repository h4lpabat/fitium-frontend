import { describe, expect, it, vi } from "vitest";

import { createTestQueryClient } from "@/shared/test/render";

import { getPaymentAttemptStore, type PaymentAttemptRecord } from "./payment-attempt-store";

const checkingRecord: PaymentAttemptRecord = {
  attempt: {
    knownPaymentIds: ["payment-1"],
    amount: 20_000,
    method: "CASH",
    userId: "user-1",
    sentAtMilliseconds: 0,
  },
  status: "checking",
};

describe("payment attempt store", () => {
  it("keeps one attempt per sale and tells its subscribers", () => {
    const store = getPaymentAttemptStore(createTestQueryClient());
    const listener = vi.fn();
    store.subscribe(listener);

    store.setRecord("sale-1", checkingRecord);

    expect(store.getRecord("sale-1")).toEqual(checkingRecord);
    expect(store.getRecord("sale-2")).toBeUndefined();
    expect(listener).toHaveBeenCalled();
  });

  it("is forgotten when the session's data is cleared (logout and login run queryClient.clear)", () => {
    const queryClient = createTestQueryClient();
    const store = getPaymentAttemptStore(queryClient);
    store.setRecord("sale-1", checkingRecord);
    const listener = vi.fn();
    store.subscribe(listener);

    queryClient.clear();

    expect(getPaymentAttemptStore(queryClient).getRecord("sale-1")).toBeUndefined();
    expect(listener).toHaveBeenCalled();
  });

  it("is not shared between query clients", () => {
    const firstStore = getPaymentAttemptStore(createTestQueryClient());
    firstStore.setRecord("sale-1", checkingRecord);

    expect(
      getPaymentAttemptStore(createTestQueryClient()).getRecord("sale-1"),
    ).toBeUndefined();
  });
});
