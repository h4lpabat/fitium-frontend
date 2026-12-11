import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createTestQueryClient } from "@/shared/test/render";

import { parseSaleDetailResponse } from "../api/sale-response";
import { resetSaleDraft, useSaleDraftStore } from "../store/sale-draft-store";
import { CUSTOMER_ID, OPEN_REGISTER_ID } from "../test/create-sale-fixtures";
import {
  WATER_PRODUCT_ID,
  buildCartLine,
  buildProductEntry,
} from "../test/sale-cart-fixtures";
import { buildSaleDetailPayload } from "../test/sale-detail-fixtures";
import {
  UNCERTAIN_SALE_SETTLE_MILLISECONDS,
  checkUncertainSale,
  getSaleAttemptListFilters,
} from "./check-uncertain-sale";
import {
  getSaleAttemptStore,
  simulateSaleAttemptPageReload,
  type SaleAttempt,
} from "./sale-attempt-store";

const { getAllSales, getSaleById } = vi.hoisted(() => ({
  getAllSales: vi.fn(),
  getSaleById: vi.fn(),
}));

vi.mock("@/features/sales/api/sale.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/sales/api/sale.api")>()),
  getAllSales,
  getSaleById,
}));

const { toastSuccess } = vi.hoisted(() => ({ toastSuccess: vi.fn() }));

vi.mock("sonner", () => ({
  toast: { success: toastSuccess, error: vi.fn(), warning: vi.fn() },
}));

const SENT_AT = Date.UTC(2026, 11, 9, 15, 0, 0);

const attempt: SaleAttempt = {
  request: {
    paymentType: "INSTALLMENTS",
    body: {
      cashRegisterId: OPEN_REGISTER_ID,
      customerId: CUSTOMER_ID,
      items: [{ productId: WATER_PRODUCT_ID, quantity: 2 }],
      initialPayment: { amount: 2_000, method: "CASH" },
    },
  },
  idempotencyKey: "attempt-key-1",
  knownSaleIds: ["old-sale"],
  userId: "user-1",
  sentAtMilliseconds: SENT_AT,
  calendarDay: "2026-12-09",
};

function buildSummary(id: string, overrides: Record<string, unknown> = {}) {
  return {
    ...parseSaleDetailResponse(buildSaleDetailPayload()),
    id,
    cashRegisterId: OPEN_REGISTER_ID,
    userId: "user-1",
    customerId: CUSTOMER_ID,
    paymentType: "INSTALLMENTS",
    ...overrides,
  };
}

function buildDetail(id: string, overrides: Record<string, unknown> = {}) {
  return parseSaleDetailResponse(
    buildSaleDetailPayload({
      id,
      cashRegisterId: OPEN_REGISTER_ID,
      userId: "user-1",
      customerId: CUSTOMER_ID,
      items: [
        {
          id: `${id}-line`,
          productId: WATER_PRODUCT_ID,
          planId: null,
          description: "Agua",
          quantity: 2,
          unitPrice: 3_000,
          subtotal: 6_000,
        },
      ],
      payments: [
        {
          id: `${id}-payment`,
          saleId: id,
          cashRegisterId: OPEN_REGISTER_ID,
          userId: "user-1",
          amount: 2_000,
          method: "CASH",
          createdAt: "2026-12-09T15:00:00.000Z",
        },
      ],
      ...overrides,
    }),
  );
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date", "setTimeout"] });
  vi.setSystemTime(SENT_AT + 1_000);
  getAllSales.mockReset();
  getSaleById.mockReset();
  toastSuccess.mockReset();
  resetSaleDraft();
  sessionStorage.clear();
  simulateSaleAttemptPageReload();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("getSaleAttemptListFilters", () => {
  it("reads the sales of the register, payment type and customer from the send day to the next", () => {
    expect(getSaleAttemptListFilters(attempt.request, "2026-12-31")).toEqual({
      cashRegisterId: OPEN_REGISTER_ID,
      paymentType: "INSTALLMENTS",
      customerId: CUSTOMER_ID,
      startDate: "2026-12-31",
      endDate: "2027-01-01",
    });
  });
});

describe("checkUncertainSale", () => {
  it("finds the new sale with the same customer, lines and user: registered, cart emptied", async () => {
    useSaleDraftStore.getState().replaceLines([buildCartLine(buildProductEntry(), 2)]);
    const queryClient = createTestQueryClient();
    getAllSales.mockResolvedValue([buildSummary("old-sale"), buildSummary("new-sale")]);
    getSaleById.mockResolvedValue(buildDetail("new-sale"));
    const sentAttempt = { ...attempt, draftId: useSaleDraftStore.getState().draftId };

    await checkUncertainSale(queryClient, sentAttempt);

    expect(getSaleById).toHaveBeenCalledWith("new-sale");
    expect(getSaleAttemptStore().getRecord()).toEqual({
      status: "registered",
      attempt: { ...sentAttempt, failedAtMilliseconds: Date.now() },
      saleId: "new-sale",
    });
    expect(useSaleDraftStore.getState().lines).toEqual([]);
  });

  it("ignores known sales, another cashier's sale and different lines; after the settle window it is not registered", async () => {
    const queryClient = createTestQueryClient();
    getAllSales.mockResolvedValue([
      buildSummary("old-sale"),
      buildSummary("other-user-sale", { userId: "user-2" }),
      buildSummary("other-lines-sale"),
    ]);
    getSaleById.mockResolvedValue(
      buildDetail("other-lines-sale", {
        items: [
          {
            id: "line",
            productId: WATER_PRODUCT_ID,
            planId: null,
            description: "Agua",
            quantity: 3,
            unitPrice: 3_000,
            subtotal: 9_000,
          },
        ],
      }),
    );

    const check = checkUncertainSale(queryClient, attempt);
    await vi.advanceTimersByTimeAsync(UNCERTAIN_SALE_SETTLE_MILLISECONDS);
    await check;

    expect(getAllSales).toHaveBeenCalledTimes(2);
    expect(getSaleById).not.toHaveBeenCalledWith("other-user-sale");
    expect(getSaleAttemptStore().getRecord()?.status).toBe("not-registered");
  });

  it("does not take a sale without the same initial payment for this one", async () => {
    const queryClient = createTestQueryClient();
    getAllSales.mockResolvedValue([buildSummary("new-sale")]);
    getSaleById.mockResolvedValue(
      buildDetail("new-sale", {
        payments: [
          {
            id: "payment-1",
            saleId: "new-sale",
            cashRegisterId: OPEN_REGISTER_ID,
            userId: "user-1",
            amount: 5_000,
            method: "CASH",
            createdAt: "2026-12-09T15:00:00.000Z",
          },
        ],
      }),
    );
    await checkUncertainSale(queryClient, {
      ...attempt,
      failedAtMilliseconds: Date.now() - UNCERTAIN_SALE_SETTLE_MILLISECONDS - 1,
    });

    expect(getSaleAttemptStore().getRecord()?.status).toBe("not-registered");
  });

  it("stays locked (check-failed) when the sales cannot be read", async () => {
    const queryClient = createTestQueryClient();
    getAllSales.mockRejectedValue(new Error("offline"));

    await checkUncertainSale(queryClient, attempt);

    expect(getSaleAttemptStore().getRecord()?.status).toBe("check-failed");
  });

  it("writes nothing once its attempt was discarded meanwhile (another user logged in)", async () => {
    useSaleDraftStore.getState().replaceLines([buildCartLine(buildProductEntry(), 2)]);
    let resolveSales: (sales: unknown) => void = () => undefined;
    getAllSales.mockReturnValue(new Promise((resolve) => { resolveSales = resolve; }));
    getSaleById.mockResolvedValue(buildDetail("new-sale"));

    const check = checkUncertainSale(createTestQueryClient(), attempt);
    getSaleAttemptStore().setRecord(null);
    resolveSales([buildSummary("new-sale")]);
    await check;

    expect(getSaleAttemptStore().getRecord()).toBeUndefined();
    expect(useSaleDraftStore.getState().lines).toHaveLength(1);
    expect(toastSuccess).not.toHaveBeenCalled();
  });

  it("does not overwrite a newer attempt with its own outcome", async () => {
    let rejectSales: (error: Error) => void = () => undefined;
    getAllSales.mockReturnValue(new Promise((_resolve, reject) => { rejectSales = reject; }));
    const newerAttempt: SaleAttempt = { ...attempt, idempotencyKey: "attempt-key-2" };

    const check = checkUncertainSale(createTestQueryClient(), attempt);
    getSaleAttemptStore().setRecord({ status: "sending", attempt: newerAttempt });
    rejectSales(new Error("offline"));
    await check;

    expect(getSaleAttemptStore().getRecord()).toEqual({ status: "sending", attempt: newerAttempt });
  });

  it("never concludes «not registered» after a success answer it could not read", async () => {
    getAllSales.mockResolvedValue([]);
    vi.setSystemTime(SENT_AT + 10 * UNCERTAIN_SALE_SETTLE_MILLISECONDS);

    await checkUncertainSale(createTestQueryClient(), { ...attempt, isAcknowledged: true });

    expect(getSaleAttemptStore().getRecord()?.status).toBe("registered-unconfirmed");
  });

  it("keeps a new cart the cashier started meanwhile when it finds the sale", async () => {
    useSaleDraftStore.getState().replaceLines([buildCartLine(buildProductEntry(), 1)]);
    getAllSales.mockResolvedValue([buildSummary("new-sale")]);
    getSaleById.mockResolvedValue(buildDetail("new-sale"));

    await checkUncertainSale(createTestQueryClient(), { ...attempt, draftId: "sent-draft" });

    expect(getSaleAttemptStore().getRecord()?.status).toBe("registered");
    expect(useSaleDraftStore.getState().lines).toHaveLength(1);
  });

  it("waits 30 s counted from the failure, not from sending (a slow request may commit late)", async () => {
    expect(UNCERTAIN_SALE_SETTLE_MILLISECONDS).toBe(30_000);
    vi.setSystemTime(SENT_AT + 60_000);
    getAllSales.mockResolvedValueOnce([]).mockResolvedValue([buildSummary("new-sale")]);
    getSaleById.mockResolvedValue(buildDetail("new-sale"));

    const check = checkUncertainSale(createTestQueryClient(), attempt);
    await vi.advanceTimersByTimeAsync(29_000);
    expect(getSaleAttemptStore().getRecord()?.status).toBe("checking");
    await vi.advanceTimersByTimeAsync(1_000);
    await check;

    expect(getSaleAttemptStore().getRecord()).toMatchObject({
      status: "registered",
      attempt: { failedAtMilliseconds: SENT_AT + 60_000 },
    });
  });

  it("checking again keeps the first failure time (no new wait once the window passed)", async () => {
    getAllSales.mockResolvedValue([]);

    await checkUncertainSale(createTestQueryClient(), {
      ...attempt,
      failedAtMilliseconds: Date.now() - 40_000,
    });

    expect(getAllSales).toHaveBeenCalledTimes(1);
    expect(getSaleAttemptStore().getRecord()?.status).toBe("not-registered");
  });
});
