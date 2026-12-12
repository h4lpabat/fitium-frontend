import { describe, expect, it } from "vitest";

import { buildPaymentsByMethod, buildStockOverview } from "../test/dashboard-fixtures";
import {
  countHiddenRestockProducts,
  formatPercentage,
  formatPercentChange,
  getVisiblePaymentMethods,
  niceMax,
  pickLabelIndices,
  toChartHeight,
} from "./dashboard-format";

describe("chart scales", () => {
  it("rounds the maximum up to a readable value", () => {
    expect(niceMax(0)).toBe(1);
    expect(niceMax(130_000)).toBe(150_000);
    expect(niceMax(3)).toBe(3);
  });

  it("turns values into heights from 0 to 100", () => {
    expect(toChartHeight(50, 100)).toBe(50);
    expect(toChartHeight(150, 100)).toBe(100);
    expect(toChartHeight(0, 100)).toBe(0);
    expect(toChartHeight(10, 0)).toBe(0);
  });

  it("picks axis labels without crowding, always first and last", () => {
    expect(pickLabelIndices(0)).toEqual([]);
    expect(pickLabelIndices(5)).toEqual([0, 1, 2, 3, 4]);
    expect(pickLabelIndices(30)).toEqual([0, 7, 15, 22, 29]);
  });
});

describe("percentages", () => {
  it("shows the sign only when it adds information", () => {
    expect(formatPercentChange(12.5)).toBe("+12,5 %");
    expect(formatPercentChange(-3)).toBe("-3 %");
    expect(formatPercentChange(0)).toBe("0 %");
    expect(formatPercentage(42.25)).toBe("42,25 %");
  });
});

describe("countHiddenRestockProducts", () => {
  it("counts out-of-stock and low-stock products left out of the list (6 out + 4 low, list of 6)", () => {
    const lowStock = Array.from({ length: 6 }, (_, index) => ({
      id: `out-${index}`,
      name: `Agotado ${index}`,
      stock: 0,
      price: 1_000,
      categoryName: "Bebidas",
    }));

    expect(
      countHiddenRestockProducts(
        buildStockOverview({ outOfStockCount: 6, lowStockCount: 4, lowStock }),
      ),
    ).toBe(4);
  });

  it("3 out + 10 low with a list of 6 hides 7", () => {
    const lowStock = Array.from({ length: 6 }, (_, index) => ({
      id: `p-${index}`,
      name: `Producto ${index}`,
      stock: index < 3 ? 0 : 2,
      price: 1_000,
      categoryName: "Snacks",
    }));

    expect(
      countHiddenRestockProducts(
        buildStockOverview({ outOfStockCount: 3, lowStockCount: 10, lowStock }),
      ),
    ).toBe(7);
  });

  it("never goes below zero", () => {
    expect(
      countHiddenRestockProducts(buildStockOverview({ outOfStockCount: 0, lowStockCount: 0 })),
    ).toBe(0);
  });
});

describe("getVisiblePaymentMethods", () => {
  it("hides the card row when nothing was paid by card", () => {
    expect(
      getVisiblePaymentMethods(buildPaymentsByMethod()).map((row) => row.method),
    ).toEqual(["CASH", "TRANSFER"]);
  });

  it("keeps historical card payments and zero rows of the selectable methods", () => {
    const payments = buildPaymentsByMethod({
      methods: [
        { method: "CASH", amount: 0, count: 0, percentage: 0 },
        { method: "CARD", amount: 50_000, count: 1, percentage: 100 },
        { method: "TRANSFER", amount: 0, count: 0, percentage: 0 },
      ],
    });

    expect(getVisiblePaymentMethods(payments).map((row) => row.method)).toEqual([
      "CASH",
      "CARD",
      "TRANSFER",
    ]);
  });
});
