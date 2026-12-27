import { describe, expect, it } from "vitest";

import {
  buildCancelledSaleDetailPayload,
  buildSaleDetailPayload,
} from "../test/sale-detail-fixtures";
import {
  INCOMPLETE_SALE_DETAIL_RESPONSE_MESSAGE,
  INCOMPLETE_SALES_LIST_RESPONSE_MESSAGE,
  parseSaleDetailResponse,
  parseSalesListResponse,
} from "./sale-response";

function buildSaleSummaryPayload(overrides: Record<string, unknown> = {}) {
  return {
    id: "sale-1",
    cashRegisterId: "cash-1",
    userId: "user-1",
    customerId: "customer-1",
    paymentType: "CASH",
    status: "PAID",
    total: 100_000,
    pendingBalance: 0,
    createdAt: "2026-12-06T15:00:00.000Z",
    cancelledAt: null,
    cancelledById: null,
    cancellationReason: null,
    saleNumber: 45,
    ...overrides,
  };
}

describe("parseSalesListResponse", () => {
  it("validates a sales page and keeps its pagination fields", () => {
    const salesPage = parseSalesListResponse({
      items: [buildSaleSummaryPayload()],
      page: 1,
      pageSize: 100,
      total: 1,
    });

    expect(salesPage.items).toHaveLength(1);
    expect(salesPage.items[0]).toMatchObject({
      id: "sale-1",
      userId: "user-1",
      total: 100_000,
      pendingBalance: 0,
    });
    expect(salesPage).toMatchObject({ page: 1, pageSize: 100, total: 1 });
  });

  it("rejects a sale without userId instead of inventing one", () => {
    const salePayload: Record<string, unknown> = buildSaleSummaryPayload();
    delete salePayload.userId;

    expect(() =>
      parseSalesListResponse({
        items: [salePayload],
        page: 1,
        pageSize: 100,
        total: 1,
      }),
    ).toThrowError(INCOMPLETE_SALES_LIST_RESPONSE_MESSAGE);
  });

  it("rejects an unknown sale status", () => {
    expect(() =>
      parseSalesListResponse({
        items: [buildSaleSummaryPayload({ status: "REFUNDED" })],
        page: 1,
        pageSize: 100,
        total: 1,
      }),
    ).toThrowError(INCOMPLETE_SALES_LIST_RESPONSE_MESSAGE);
  });

  it("rejects a page without the pagination fields", () => {
    expect(() =>
      parseSalesListResponse({
        items: [buildSaleSummaryPayload()],
        total: 1,
      }),
    ).toThrowError(INCOMPLETE_SALES_LIST_RESPONSE_MESSAGE);
  });
});

describe("parseSaleDetailResponse", () => {
  it("validates the full sale with its items, payments and memberships", () => {
    const sale = parseSaleDetailResponse(buildSaleDetailPayload());

    expect(sale).toMatchObject({
      id: "sale-1",
      userId: "user-1",
      total: 130_000,
      pendingBalance: 50_000,
      cancelledAt: null,
      cancellationReason: null,
      saleNumber: 45,
    });
    expect(sale.items).toHaveLength(2);
    expect(sale.payments.map((payment) => payment.method)).toEqual([
      "CASH",
      "CARD",
    ]);
    expect(sale.memberships[0]).toMatchObject({
      startDate: "2026-12-01",
      endDate: "2027-01-01",
    });
  });

  it("keeps when and why a cancelled sale was cancelled", () => {
    const sale = parseSaleDetailResponse(buildCancelledSaleDetailPayload());

    expect(sale.status).toBe("CANCELLED");
    expect(sale.cancelledAt).toBe("2026-12-03T14:30:00.000Z");
    expect(sale.cancelledById).toBe("user-1");
    expect(sale.cancellationReason).toBe("Cliente pidió la devolución");
  });

  it("keeps who registered each payment and in which register (backend PaymentOutput)", () => {
    const sale = parseSaleDetailResponse(buildSaleDetailPayload());

    expect(sale.payments[0]).toMatchObject({
      id: "payment-1",
      userId: "user-1",
      cashRegisterId: "cash-1",
    });
  });

  it("rejects a payment without its user or register", () => {
    const salePayload = buildSaleDetailPayload();
    const [firstPayment, ...otherPayments] = salePayload.payments;
    const { userId: _userId, ...paymentWithoutUser } = firstPayment;

    expect(() =>
      parseSaleDetailResponse({
        ...salePayload,
        payments: [paymentWithoutUser, ...otherPayments],
      }),
    ).toThrowError(INCOMPLETE_SALE_DETAIL_RESPONSE_MESSAGE);
  });

  it("rejects a sale without the cancellation fields instead of guessing", () => {
    const salePayload: Record<string, unknown> = buildSaleDetailPayload();
    delete salePayload.cancellationReason;

    expect(() => parseSaleDetailResponse(salePayload)).toThrowError(
      INCOMPLETE_SALE_DETAIL_RESPONSE_MESSAGE,
    );
  });

  it("rejects an unknown payment method", () => {
    const salePayload = buildSaleDetailPayload({
      payments: [
        {
          id: "payment-1",
          amount: 10_000,
          method: "CHEQUE",
          createdAt: "2026-12-01T15:00:00.000Z",
        },
      ],
    });

    expect(() => parseSaleDetailResponse(salePayload)).toThrowError(
      INCOMPLETE_SALE_DETAIL_RESPONSE_MESSAGE,
    );
  });

  it("rejects a membership day that is not YYYY-MM-DD", () => {
    const salePayload = buildSaleDetailPayload({
      memberships: [
        {
          ...buildSaleDetailPayload().memberships[0],
          endDate: "2027-01-01T05:00:00.000Z",
        },
      ],
    });

    expect(() => parseSaleDetailResponse(salePayload)).toThrowError(
      INCOMPLETE_SALE_DETAIL_RESPONSE_MESSAGE,
    );
  });
});
