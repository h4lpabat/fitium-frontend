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
import { getSaleAttemptStore, type SaleAttempt } from "./sale-attempt-store";

const { getAllSales, getSaleById } = vi.hoisted(() => ({
  getAllSales: vi.fn(),
  getSaleById: vi.fn(),
}));

vi.mock("@/features/sales/api/sale.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/sales/api/sale.api")>()),
  getAllSales,
  getSaleById,
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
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
  resetSaleDraft();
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

    await checkUncertainSale(queryClient, attempt);

    expect(getSaleById).toHaveBeenCalledWith("new-sale");
    expect(getSaleAttemptStore(queryClient).getRecord()).toEqual({
      status: "registered",
      attempt,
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
    expect(getSaleAttemptStore(queryClient).getRecord()?.status).toBe("not-registered");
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
    vi.setSystemTime(SENT_AT + UNCERTAIN_SALE_SETTLE_MILLISECONDS + 1);

    await checkUncertainSale(queryClient, attempt);

    expect(getSaleAttemptStore(queryClient).getRecord()?.status).toBe("not-registered");
  });

  it("stays locked (check-failed) when the sales cannot be read", async () => {
    const queryClient = createTestQueryClient();
    getAllSales.mockRejectedValue(new Error("offline"));

    await checkUncertainSale(queryClient, attempt);

    expect(getSaleAttemptStore(queryClient).getRecord()?.status).toBe("check-failed");
  });
});
