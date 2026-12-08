import { describe, expect, it } from "vitest";

import {
  INCOMPLETE_SALES_LIST_RESPONSE_MESSAGE,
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
