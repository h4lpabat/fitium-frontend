import { beforeEach, describe, expect, it, vi } from "vitest";

const { get } = vi.hoisted(() => ({
  get: vi.fn(),
}));

vi.mock("@/shared/api/http", () => ({
  http: { get },
  getApiErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

import { getPayments } from "./payment-list.api";
import { INCOMPLETE_PAYMENTS_LIST_RESPONSE_MESSAGE } from "./payment-list-response";

const PAYMENT_PAYLOAD = {
  id: "payment-1",
  saleId: "sale-1",
  saleNumber: 45,
  cashRegisterId: "register-1",
  userId: "user-1",
  amount: 50_000,
  method: "CASH",
  createdAt: "2026-12-06T15:00:00.000Z",
};

function buildEnvelope(payload: unknown) {
  return { data: { success: true, data: payload } };
}

beforeEach(() => {
  get.mockReset();
});

describe("getPayments", () => {
  it("asks GET /payments with only the filters it was given and the abort signal", async () => {
    get.mockResolvedValue(buildEnvelope([PAYMENT_PAYLOAD]));
    const controller = new AbortController();

    const payments = await getPayments(
      { cashRegisterId: "register-1" },
      controller.signal,
    );

    expect(get).toHaveBeenCalledWith("/payments", {
      params: { cashRegisterId: "register-1" },
      signal: controller.signal,
    });
    expect(payments).toEqual([PAYMENT_PAYLOAD]);
  });

  it("accepts a payment without date (the backend allows null)", async () => {
    get.mockResolvedValue(
      buildEnvelope([{ ...PAYMENT_PAYLOAD, createdAt: null }]),
    );

    await expect(getPayments({ cashRegisterId: "register-1" })).resolves.toEqual(
      [{ ...PAYMENT_PAYLOAD, createdAt: null }],
    );
  });

  it.each([
    ["a non-array payload", { items: [] }],
    ["an unknown method", [{ ...PAYMENT_PAYLOAD, method: "CHECK" }]],
    ["a non-integer amount", [{ ...PAYMENT_PAYLOAD, amount: 10.5 }]],
    ["a payment without sale", [{ ...PAYMENT_PAYLOAD, saleId: undefined }]],
  ])("rejects %s with a readable message", async (_case, payload) => {
    get.mockResolvedValue(buildEnvelope(payload));

    await expect(getPayments({ cashRegisterId: "register-1" })).rejects.toThrow(
      INCOMPLETE_PAYMENTS_LIST_RESPONSE_MESSAGE,
    );
  });
});
