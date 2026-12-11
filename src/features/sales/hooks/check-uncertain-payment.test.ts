import { beforeEach, describe, expect, it, vi } from "vitest";

import { createTestQueryClient } from "@/shared/test/render";

import { parseSaleDetailResponse } from "../api/sale-response";
import { buildSaleDetailPayload } from "../test/sale-detail-fixtures";
import { checkUncertainPayment } from "./check-uncertain-payment";
import type { PaymentAttempt } from "./payment-attempt-store";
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
});
