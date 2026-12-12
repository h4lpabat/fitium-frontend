import { beforeEach, describe, expect, it, vi } from "vitest";

const { get } = vi.hoisted(() => ({ get: vi.fn() }));

vi.mock("@/shared/api/http", () => ({ http: { get } }));

import {
  buildMembershipsOverview,
  buildNewCustomers,
  buildPaymentsByMethod,
  buildRevenueSeries,
  buildSalesByCategory,
  buildStockOverview,
  buildSummary,
  buildTopProducts,
} from "../test/dashboard-fixtures";
import {
  getDashboardMemberships,
  getDashboardNewCustomers,
  getDashboardPaymentsByMethod,
  getDashboardRevenue,
  getDashboardSalesByCategory,
  getDashboardStock,
  getDashboardSummary,
  getDashboardTopProducts,
} from "./dashboard.api";

const INCOMPLETE_RESPONSE_MESSAGE = /El servidor envió datos del dashboard incompletos/;

const range = { startDate: "2026-11-12", endDate: "2026-12-11" };

function respondWith(payload: unknown) {
  get.mockResolvedValueOnce({ data: { data: payload } });
}

beforeEach(() => {
  get.mockReset();
});

describe("dashboard api requests", () => {
  it("summary sends only the inclusive Bogota range", async () => {
    respondWith(buildSummary());

    await expect(getDashboardSummary(range)).resolves.toEqual(buildSummary());
    expect(get).toHaveBeenCalledWith("/dashboard/summary", { params: range });
  });

  it("revenue and new customers send the range and the granularity", async () => {
    respondWith(buildRevenueSeries({ granularity: "week" }));
    respondWith(buildNewCustomers({ granularity: "month" }));

    await getDashboardRevenue(range, "week");
    await getDashboardNewCustomers(range, "month");

    expect(get).toHaveBeenNthCalledWith(1, "/dashboard/revenue", {
      params: { ...range, granularity: "week" },
    });
    expect(get).toHaveBeenNthCalledWith(2, "/dashboard/new-customers", {
      params: { ...range, granularity: "month" },
    });
  });

  it("payments, top products, categories and memberships send the range", async () => {
    respondWith(buildPaymentsByMethod());
    respondWith(buildTopProducts());
    respondWith(buildSalesByCategory());
    respondWith(buildMembershipsOverview());

    await getDashboardPaymentsByMethod(range);
    await getDashboardTopProducts(range);
    await getDashboardSalesByCategory(range);
    await getDashboardMemberships(range);

    expect(get).toHaveBeenNthCalledWith(1, "/dashboard/payments-by-method", { params: range });
    expect(get).toHaveBeenNthCalledWith(2, "/dashboard/top-products", {
      params: { ...range, limit: 5 },
    });
    expect(get).toHaveBeenNthCalledWith(3, "/dashboard/sales-by-category", { params: range });
    expect(get).toHaveBeenNthCalledWith(4, "/dashboard/memberships", { params: range });
  });

  it("stock never sends dates (the endpoint rejects them): only the list limit", async () => {
    respondWith(buildStockOverview());

    await getDashboardStock();

    expect(get).toHaveBeenCalledWith("/dashboard/stock", { params: { limit: 6 } });
  });
});

describe("dashboard api response validation", () => {
  it("accepts null change percentages", async () => {
    const summary = buildSummary();
    summary.customers.newCountChangePct = null;
    respondWith(summary);

    await expect(getDashboardSummary(range)).resolves.toEqual(summary);
  });

  it("rejects fractional money (COP are integers)", async () => {
    const summary = buildSummary();
    summary.revenue.paymentsReceived = 1500.5;
    respondWith(summary);

    await expect(getDashboardSummary(range)).rejects.toThrow(INCOMPLETE_RESPONSE_MESSAGE);
  });

  it("rejects negative counts", async () => {
    respondWith(buildStockOverview({ lowStockCount: -1 }));

    await expect(getDashboardStock()).rejects.toThrow(INCOMPLETE_RESPONSE_MESSAGE);
  });

  it("rejects an unknown payment method", async () => {
    const payments = buildPaymentsByMethod();
    respondWith({ ...payments, methods: [{ ...payments.methods[0], method: "CRYPTO" }] });

    await expect(getDashboardPaymentsByMethod(range)).rejects.toThrow(
      INCOMPLETE_RESPONSE_MESSAGE,
    );
  });

  it("rejects a malformed bucket date", async () => {
    respondWith(
      buildRevenueSeries({
        points: [{ date: "12/11/2026", payments: 0, salesTotal: 0, salesCount: 0 }],
      }),
    );

    await expect(getDashboardRevenue(range, "day")).rejects.toThrow(
      INCOMPLETE_RESPONSE_MESSAGE,
    );
  });

  it("rejects a missing field in every widget response", async () => {
    const brokenResponses: Array<[() => Promise<unknown>, unknown]> = [
      [() => getDashboardTopProducts(range), { period: range, limit: 5 }],
      [() => getDashboardSalesByCategory(range), { period: range }],
      [() => getDashboardNewCustomers(range, "day"), { period: range, granularity: "day" }],
      [() => getDashboardMemberships(range), { period: range, activeCount: 1 }],
    ];

    for (const [request, payload] of brokenResponses) {
      respondWith(payload);
      await expect(request()).rejects.toThrow(INCOMPLETE_RESPONSE_MESSAGE);
    }
  });
});
