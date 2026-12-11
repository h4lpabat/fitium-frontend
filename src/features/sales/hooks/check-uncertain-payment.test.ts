import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createTestQueryClient } from "@/shared/test/render";

import { parseSaleDetailResponse } from "../api/sale-response";
import { buildSaleDetailPayload } from "../test/sale-detail-fixtures";
import { checkUncertainPayment } from "./check-uncertain-payment";
import { getPaymentAttemptStore, type PaymentAttempt } from "./payment-attempt-store";
import { getPaymentIdempotencyKey } from "./payment-idempotency-keys";

const { getSaleById } = vi.hoisted(() => ({ getSaleById: vi.fn() }));

vi.mock("@/features/sales/api/sale.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/sales/api/sale.api")>()),
  getSaleById,
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

const paymentRequest = { amount: 20_000, method: "TRANSFER", userId: "user-1" } as const;

function buildSaleWithSavedAttempt() {
  const payload = buildSaleDetailPayload();

  return parseSaleDetailResponse({
    ...payload,
    payments: [
      ...payload.payments,
      {
        id: "payment-3",
        saleId: "sale-1",
        cashRegisterId: "cash-9",
        userId: "user-1",
        amount: 20_000,
        method: "TRANSFER",
        createdAt: "2026-12-08T15:00:00.000Z",
      },
    ],
  });
}

beforeEach(() => {
  sessionStorage.clear();
  getSaleById.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("checkUncertainPayment", () => {
  it("spends the payment's key once it finds it saved: a later identical payment is a new one", async () => {
    const attemptKey = getPaymentIdempotencyKey("sale-1", paymentRequest);
    const attempt: PaymentAttempt = {
      knownPaymentIds: ["payment-1", "payment-2"],
      ...paymentRequest,
      sentAtMilliseconds: Date.now(),
    };
    getSaleById.mockResolvedValue(buildSaleWithSavedAttempt());

    await checkUncertainPayment(createTestQueryClient(), "sale-1", attempt);

    expect(getPaymentIdempotencyKey("sale-1", paymentRequest)).not.toBe(attemptKey);
  });

  it("waits 30 s counted from the failure (not from sending) before saying the payment is missing", async () => {
    vi.useFakeTimers();
    const queryClient = createTestQueryClient();
    const store = getPaymentAttemptStore(queryClient);
    // Sent long ago: the request itself took a minute to fail.
    const attempt: PaymentAttempt = {
      knownPaymentIds: ["payment-1", "payment-2"],
      ...paymentRequest,
      sentAtMilliseconds: Date.now() - 60_000,
    };
    getSaleById
      .mockResolvedValueOnce(parseSaleDetailResponse(buildSaleDetailPayload()))
      .mockResolvedValue(buildSaleWithSavedAttempt());

    const check = checkUncertainPayment(queryClient, "sale-1", attempt);
    await vi.advanceTimersByTimeAsync(29_000);

    expect(store.getRecord("sale-1")?.status).toBe("checking");
    expect(getSaleById).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1_000);
    await check;

    expect(getSaleById).toHaveBeenCalledTimes(2);
    expect(store.getRecord("sale-1")).toBeUndefined();
  });

  it("checking again keeps the failure time: once 30 s have passed it answers at once", async () => {
    vi.useFakeTimers();
    const queryClient = createTestQueryClient();
    const store = getPaymentAttemptStore(queryClient);
    const failedAtMilliseconds = Date.now() - 31_000;
    const attempt: PaymentAttempt = {
      knownPaymentIds: ["payment-1", "payment-2"],
      ...paymentRequest,
      sentAtMilliseconds: Date.now(),
      failedAtMilliseconds,
    };
    getSaleById.mockResolvedValue(parseSaleDetailResponse(buildSaleDetailPayload()));

    await checkUncertainPayment(queryClient, "sale-1", attempt);

    expect(getSaleById).toHaveBeenCalledTimes(1);
    expect(store.getRecord("sale-1")).toMatchObject({
      status: "not-registered",
      attempt: { failedAtMilliseconds },
    });
  });
});
