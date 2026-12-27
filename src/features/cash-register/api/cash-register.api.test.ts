import { AxiosError, AxiosHeaders } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { get, getAllSalesWithConsistency, getPayments } = vi.hoisted(() => ({
  get: vi.fn(),
  getAllSalesWithConsistency: vi.fn(),
  getPayments: vi.fn(),
}));

vi.mock("@/shared/api/http", () => ({
  http: { get },
  getApiErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

vi.mock("@/features/sales", () => ({ getAllSalesWithConsistency, getPayments }));

import {
  getCashRegisterCloseDetail,
  getCashRegisterShift,
  getCashRegisterSummary,
} from "@/features/cash-register/api/cash-register.api";
import { INCOMPLETE_CASH_REGISTER_SUMMARY_RESPONSE_MESSAGE } from "@/features/cash-register/api/cash-register-summary-response";

const SUMMARY_PAYLOAD = {
  id: "register-1",
  status: "OPEN",
  // 21 Nov 2026 at 21:30 in Bogota.
  openedAt: "2026-11-22T02:30:00.000Z",
  closedAt: null,
  registerNumber: 12,
  initialAmount: 150_000,
  paymentsByMethod: { CASH: 50_000, CARD: 0, TRANSFER: 0 },
  expectedCashNow: 200_000,
  expectedAmount: null,
  countedAmount: null,
  difference: null,
  salesCount: 1,
  cancelledSalesCount: 0,
  pendingBalanceTotal: 0,
};

const SALE = {
  id: "sale-1",
  cashRegisterId: "register-1",
  userId: "user-1",
  customerId: null,
  paymentType: "CASH",
  status: "PAID",
  total: 50_000,
  pendingBalance: 0,
  createdAt: "2026-11-22T02:45:00.000Z",
  cancelledAt: null,
  cancelledById: null,
  cancellationReason: null,
  saleNumber: 45,
};

const PAYMENT = {
  id: "payment-1",
  saleId: "sale-1",
  saleNumber: 45,
  cashRegisterId: "register-1",
  userId: "user-1",
  amount: 50_000,
  method: "CASH",
  createdAt: "2026-11-22T02:45:00.000Z",
};

function buildEnvelope(payload: unknown) {
  return { data: { success: true, data: payload } };
}

beforeEach(() => {
  get.mockReset();
  getAllSalesWithConsistency.mockReset();
  getPayments.mockReset();
});

describe("getCashRegisterSummary", () => {
  it("asks the register summary endpoint and validates it", async () => {
    get.mockResolvedValue(buildEnvelope(SUMMARY_PAYLOAD));
    const controller = new AbortController();

    await expect(
      getCashRegisterSummary("register-1", controller.signal),
    ).resolves.toEqual(SUMMARY_PAYLOAD);
    expect(get).toHaveBeenCalledWith("/cash-registers/register-1/summary", {
      signal: controller.signal,
    });
  });

  it.each([
    ["a missing total", { ...SUMMARY_PAYLOAD, expectedCashNow: undefined }],
    ["a decimal amount", { ...SUMMARY_PAYLOAD, initialAmount: 10.5 }],
    ["an unknown status", { ...SUMMARY_PAYLOAD, status: "PAUSED" }],
    ["an incomplete method breakdown", { ...SUMMARY_PAYLOAD, paymentsByMethod: { CASH: 1 } }],
  ])("rejects %s with a readable message", async (_case, payload) => {
    get.mockResolvedValue(buildEnvelope(payload));

    await expect(getCashRegisterSummary("register-1")).rejects.toThrow(
      INCOMPLETE_CASH_REGISTER_SUMMARY_RESPONSE_MESSAGE,
    );
  });
});

describe("getCashRegisterCloseDetail", () => {
  it("reads the up-to-date summary so an open register shows its cash movements and expected amount", async () => {
    // Card and transfer payments never reach the drawer.
    get.mockResolvedValue(
      buildEnvelope({
        ...SUMMARY_PAYLOAD,
        paymentsByMethod: { CASH: 50_000, CARD: 30_000, TRANSFER: 40_000 },
      }),
    );

    await expect(getCashRegisterCloseDetail("register-1")).resolves.toEqual({
      id: "register-1",
      status: "OPEN",
      openedAt: "2026-11-22T02:30:00.000Z",
      closedAt: null,
      registerNumber: 12,
      initialAmount: 150_000,
      cashMovement: 50_000,
      expectedAmount: 200_000,
      countedAmount: null,
    });
    expect(get).toHaveBeenCalledWith("/cash-registers/register-1/summary", {
      signal: undefined,
    });
  });

  it("keeps the expected amount stored at closing for a closed register", async () => {
    get.mockResolvedValue(
      buildEnvelope({
        ...SUMMARY_PAYLOAD,
        status: "CLOSED",
        closedAt: "2026-11-22T10:00:00.000Z",
        expectedCashNow: 210_000,
        expectedAmount: 200_000,
        countedAmount: 198_000,
        difference: -2_000,
      }),
    );

    await expect(getCashRegisterCloseDetail("register-1")).resolves.toMatchObject({
      status: "CLOSED",
      expectedAmount: 200_000,
      countedAmount: 198_000,
    });
  });

  it("returns null when the register does not exist", async () => {
    get.mockRejectedValue(
      new AxiosError("Not Found", "ERR_BAD_REQUEST", undefined, undefined, {
        status: 404,
        statusText: "Not Found",
        data: {},
        headers: {},
        config: { headers: new AxiosHeaders() },
      }),
    );

    await expect(getCashRegisterCloseDetail("missing")).resolves.toBeNull();
  });

  it("propagates any other failure", async () => {
    get.mockRejectedValue(new Error("offline"));

    await expect(getCashRegisterCloseDetail("register-1")).rejects.toThrow(
      "offline",
    );
  });
});

describe("getCashRegisterShift", () => {
  it("reads the shift's sales from its Bogota opening day to the day after today, and every payment of the register", async () => {
    get.mockResolvedValue(buildEnvelope(SUMMARY_PAYLOAD));
    getAllSalesWithConsistency.mockResolvedValue({ sales: [SALE], isConsistent: true });
    getPayments.mockResolvedValue([PAYMENT]);
    const controller = new AbortController();

    const shift = await getCashRegisterShift(
      "register-1",
      controller.signal,
      new Date("2026-11-23T15:00:00.000Z"),
    );

    expect(getAllSalesWithConsistency).toHaveBeenCalledWith(
      { cashRegisterId: "register-1", startDate: "2026-11-21", endDate: "2026-11-24" },
      expect.any(AbortSignal),
    );
    expect(getPayments).toHaveBeenCalledWith(
      { cashRegisterId: "register-1" },
      expect.any(AbortSignal),
    );
    expect(shift.summary).toEqual(SUMMARY_PAYLOAD);
    expect(shift.movements).toEqual([
      {
        id: "payment-1",
        kind: "CASH_SALE",
        saleId: "sale-1",
        saleNumber: 45,
        occurredAt: "2026-11-22T02:45:00.000Z",
        amount: 50_000,
        method: "CASH",
        isExcludedFromTotals: false,
      },
    ]);
  });

  it("reaches the day after the newest payment when the device clock is more than a day behind", async () => {
    get.mockResolvedValue(buildEnvelope(SUMMARY_PAYLOAD));
    getAllSalesWithConsistency.mockResolvedValue({ sales: [], isConsistent: true });
    getPayments.mockResolvedValue([
      PAYMENT,
      // 25 Nov 2026 at 22:00 in Bogota.
      { ...PAYMENT, id: "payment-2", createdAt: "2026-11-26T03:00:00.000Z" },
      { ...PAYMENT, id: "payment-3", createdAt: null },
    ]);

    // The device believes it is 22 Nov (Bogota): three days behind.
    await getCashRegisterShift("register-1", undefined, new Date("2026-11-22T15:00:00.000Z"));

    expect(getAllSalesWithConsistency).toHaveBeenCalledWith(
      { cashRegisterId: "register-1", startDate: "2026-11-21", endDate: "2026-11-26" },
      expect.any(AbortSignal),
    );
  });

  it("never ends the range before the opening day (device clock before the opening, no payments)", async () => {
    get.mockResolvedValue(buildEnvelope(SUMMARY_PAYLOAD));
    getAllSalesWithConsistency.mockResolvedValue({ sales: [], isConsistent: true });
    getPayments.mockResolvedValue([]);

    await getCashRegisterShift("register-1", undefined, new Date("2026-11-10T15:00:00.000Z"));

    expect(getAllSalesWithConsistency).toHaveBeenCalledWith(
      { cashRegisterId: "register-1", startDate: "2026-11-21", endDate: "2026-11-21" },
      expect.any(AbortSignal),
    );
  });

  it("tells whether the shift's sales list is complete", async () => {
    get.mockResolvedValue(buildEnvelope(SUMMARY_PAYLOAD));
    getPayments.mockResolvedValue([PAYMENT]);
    getAllSalesWithConsistency.mockResolvedValueOnce({ sales: [SALE], isConsistent: true });

    await expect(getCashRegisterShift("register-1")).resolves.toMatchObject({
      areSalesComplete: true,
    });

    getAllSalesWithConsistency.mockResolvedValueOnce({ sales: [SALE], isConsistent: false });

    await expect(getCashRegisterShift("register-1")).resolves.toMatchObject({
      areSalesComplete: false,
    });
  });

  it("reads the summary only once when the movements add up to it", async () => {
    get.mockResolvedValue(buildEnvelope(SUMMARY_PAYLOAD));
    getAllSalesWithConsistency.mockResolvedValue({ sales: [SALE], isConsistent: true });
    getPayments.mockResolvedValue([PAYMENT]);

    await getCashRegisterShift("register-1");

    expect(get).toHaveBeenCalledTimes(1);
  });

  it("re-reads the summary once, silently, when the movements do not add up, and keeps the newer one", async () => {
    // A payment landed between the summary and the lists.
    const newerSummary = {
      ...SUMMARY_PAYLOAD,
      paymentsByMethod: { CASH: 80_000, CARD: 0, TRANSFER: 0 },
      expectedCashNow: 230_000,
    };
    get
      .mockResolvedValueOnce(buildEnvelope(SUMMARY_PAYLOAD))
      .mockResolvedValueOnce(buildEnvelope(newerSummary));
    getAllSalesWithConsistency.mockResolvedValue({ sales: [SALE], isConsistent: true });
    getPayments.mockResolvedValue([
      PAYMENT,
      { ...PAYMENT, id: "payment-2", saleId: "earlier-sale", amount: 30_000 },
    ]);

    const shift = await getCashRegisterShift("register-1");

    expect(get).toHaveBeenCalledTimes(2);
    expect(get).toHaveBeenLastCalledWith("/cash-registers/register-1/summary", {
      signal: expect.any(AbortSignal),
    });
    expect(shift.summary).toEqual(newerSummary);
  });

  it("re-reads the summary only once even if it still does not add up", async () => {
    get.mockResolvedValue(
      buildEnvelope({ ...SUMMARY_PAYLOAD, paymentsByMethod: { CASH: 1, CARD: 0, TRANSFER: 0 } }),
    );
    getAllSalesWithConsistency.mockResolvedValue({ sales: [SALE], isConsistent: true });
    getPayments.mockResolvedValue([PAYMENT]);

    const shift = await getCashRegisterShift("register-1");

    expect(get).toHaveBeenCalledTimes(2);
    expect(shift.summary.paymentsByMethod.CASH).toBe(1);
  });

  it("bounds a closed shift's sales by its Bogota closing day", async () => {
    get.mockResolvedValue(
      buildEnvelope({
        ...SUMMARY_PAYLOAD,
        status: "CLOSED",
        // 22 Nov 2026 at 23:00 in Bogota.
        closedAt: "2026-11-23T04:00:00.000Z",
      }),
    );
    getAllSalesWithConsistency.mockResolvedValue({ sales: [], isConsistent: true });
    getPayments.mockResolvedValue([]);

    await getCashRegisterShift("register-1", undefined, new Date("2026-12-01T15:00:00.000Z"));

    expect(getAllSalesWithConsistency).toHaveBeenCalledWith(
      { cashRegisterId: "register-1", startDate: "2026-11-21", endDate: "2026-11-22" },
      expect.any(AbortSignal),
    );
  });

  it("does not read sales and cancels the payments request when the summary is invalid", async () => {
    get.mockResolvedValue(buildEnvelope({ ...SUMMARY_PAYLOAD, openedAt: null }));
    getPayments.mockReturnValue(new Promise(() => {}));

    await expect(getCashRegisterShift("register-1")).rejects.toThrow(
      INCOMPLETE_CASH_REGISTER_SUMMARY_RESPONSE_MESSAGE,
    );
    expect(getAllSalesWithConsistency).not.toHaveBeenCalled();
    const paymentsSignal: AbortSignal = getPayments.mock.calls[0][1];
    expect(paymentsSignal.aborted).toBe(true);
  });

  it("cancels the summary request when the payments request fails first", async () => {
    get.mockReturnValue(new Promise(() => {}));
    getPayments.mockRejectedValue(new Error("payments down"));

    await expect(getCashRegisterShift("register-1")).rejects.toThrow("payments down");
    const summarySignal: AbortSignal = get.mock.calls[0][1].signal;
    expect(summarySignal.aborted).toBe(true);
    expect(getAllSalesWithConsistency).not.toHaveBeenCalled();
  });

  it("forwards a cancellation of the query to every request it started", async () => {
    get.mockReturnValue(new Promise(() => {}));
    getPayments.mockReturnValue(new Promise(() => {}));
    const controller = new AbortController();

    void getCashRegisterShift("register-1", controller.signal).catch(() => undefined);
    controller.abort();

    expect(get.mock.calls[0][1].signal.aborted).toBe(true);
    expect(getPayments.mock.calls[0][1].aborted).toBe(true);
  });
});
