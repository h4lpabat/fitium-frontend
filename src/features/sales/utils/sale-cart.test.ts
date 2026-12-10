import { describe, expect, it } from "vitest";

import {
  MONTHLY_PLAN_ID,
  WATER_PRODUCT_ID,
  buildCartLine,
  buildPlanEntry,
  buildProductEntry,
} from "../test/sale-cart-fixtures";
import {
  buildSaleCreateLines,
  getSaleCartTotal,
  getSaleCartUnitCount,
  getSalePlanLine,
} from "./sale-cart";

const water = buildProductEntry();
const monthlyPlan = buildPlanEntry();

describe("sale cart", () => {
  it("adds up the total and the units of every line", () => {
    const lines = [buildCartLine(water, 3), buildCartLine(monthlyPlan)];

    expect(getSaleCartTotal(lines)).toBe(3 * 3_000 + 80_000);
    expect(getSaleCartUnitCount(lines)).toBe(4);
  });

  it("finds the plan line, if any", () => {
    expect(getSalePlanLine([buildCartLine(water), buildCartLine(monthlyPlan)])).toEqual(
      buildCartLine(monthlyPlan),
    );
    expect(getSalePlanLine([buildCartLine(water)])).toBeNull();
  });

  it("sends only ids and quantities (never prices or totals), the plan always with quantity 1", () => {
    const createLines = buildSaleCreateLines([
      buildCartLine(water, 3),
      buildCartLine(monthlyPlan, 7),
    ]);

    expect(createLines).toEqual([
      { productId: WATER_PRODUCT_ID, quantity: 3 },
      { planId: MONTHLY_PLAN_ID, quantity: 1 },
    ]);
    expect(JSON.stringify(createLines)).not.toMatch(/price|total|Balance/i);
  });
});
