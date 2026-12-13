import { describe, expect, it } from "vitest";

import { formatCurrency } from "@/shared/utils/format";

import {
  MONTHLY_PLAN_ID,
  PROTEIN_PRODUCT_ID,
  buildCartLine,
  buildPlanEntry,
  buildPlanRow,
  buildProductEntry,
  buildProductRow,
} from "../test/sale-cart-fixtures";
import {
  describeSaleCartChange,
  reviewSaleCartAgainstCatalog,
} from "./sale-cart-review";

const water = buildProductEntry({ price: 3_000, stock: 4 });
const protein = buildProductEntry({
  id: `product:${PROTEIN_PRODUCT_ID}`,
  sourceId: PROTEIN_PRODUCT_ID,
  name: "Proteína",
  price: 25_000,
  stock: 5,
});
const monthlyPlan = buildPlanEntry({ price: 80_000 });

describe("reviewSaleCartAgainstCatalog", () => {
  it("reports no change and the same total when the server data matches", () => {
    const review = reviewSaleCartAgainstCatalog(
      [buildCartLine(water, 2), buildCartLine(monthlyPlan)],
      [buildProductRow({ price: 3_000, stock: 10 })],
      [buildPlanRow({ price: 80_000 })],
    );

    expect(review.changes).toEqual([]);
    expect(review.currentTotal).toBe(2 * 3_000 + 80_000);
    // The known stock is refreshed silently: it only limits quantities.
    expect(review.currentLines[0].entry.stock).toBe(10);
  });

  it("computes the total with the current server prices and lists each price change", () => {
    const review = reviewSaleCartAgainstCatalog(
      [buildCartLine(water, 2), buildCartLine(monthlyPlan)],
      [buildProductRow({ price: 3_500 })],
      [buildPlanRow({ price: 90_000 })],
    );

    expect(review.currentTotal).toBe(2 * 3_500 + 90_000);
    expect(review.changes).toEqual([
      { kind: "price-changed", entryId: water.id, name: "Agua", previousPrice: 3_000, currentPrice: 3_500 },
      { kind: "price-changed", entryId: monthlyPlan.id, name: "Plan Mensual", previousPrice: 80_000, currentPrice: 90_000 },
    ]);
  });

  it("drops inactive, deleted and sold out entries and caps quantities to the current stock", () => {
    const review = reviewSaleCartAgainstCatalog(
      [
        buildCartLine(water, 4),
        buildCartLine(protein, 2),
        buildCartLine(monthlyPlan),
      ],
      [buildProductRow({ stock: 1 }), buildProductRow({ id: PROTEIN_PRODUCT_ID, name: "Proteína", isActive: false })],
      [buildPlanRow({ id: "another-plan" })],
    );

    expect(review.currentLines).toEqual([
      buildCartLine({ ...water, stock: 1, detail: "1 unidad disponible" }, 1),
    ]);
    expect(review.currentTotal).toBe(3_000);
    expect(review.changes).toEqual([
      { kind: "stock-reduced", entryId: water.id, name: "Agua", requestedQuantity: 4, availableQuantity: 1 },
      { kind: "unavailable", entryId: protein.id, name: "Proteína", reason: "inactive" },
      { kind: "unavailable", entryId: monthlyPlan.id, name: "Plan Mensual", reason: "removed" },
    ]);
  });

  it("treats a product without stock and an inactive plan as unavailable", () => {
    const review = reviewSaleCartAgainstCatalog(
      [buildCartLine(water), buildCartLine(monthlyPlan)],
      [buildProductRow({ stock: 0 })],
      [buildPlanRow({ id: MONTHLY_PLAN_ID, status: false })],
    );

    expect(review.currentLines).toEqual([]);
    expect(review.changes.map((change) => change.kind === "unavailable" && change.reason)).toEqual([
      "sold-out",
      "inactive",
    ]);
  });
});

describe("describeSaleCartChange", () => {
  it("explains each change in plain words", () => {
    expect(
      describeSaleCartChange({ kind: "price-changed", entryId: "a", name: "Agua", previousPrice: 3_000, currentPrice: 3_500 }),
    ).toBe(`Agua: el precio cambió de ${formatCurrency(3_000)} a ${formatCurrency(3_500)}.`);
    expect(
      describeSaleCartChange({ kind: "stock-reduced", entryId: "a", name: "Agua", requestedQuantity: 4, availableQuantity: 1 }),
    ).toBe("Agua: solo queda 1 unidad (tenías 4 en el carrito).");
    expect(
      describeSaleCartChange({ kind: "unavailable", entryId: "a", name: "Agua", reason: "sold-out" }),
    ).toBe("Agua: ya no tiene stock y se quitará del carrito.");
    expect(
      describeSaleCartChange({ kind: "unavailable", entryId: "a", name: "Plan Mensual", reason: "inactive" }),
    ).toBe("Plan mensual: está desactivado y se quitará del carrito.");
    expect(
      describeSaleCartChange({ kind: "unavailable", entryId: "a", name: "Agua", reason: "removed" }),
    ).toBe("Agua: ya no existe y se quitará del carrito.");
  });

  it("names the product in sentence case when it is stored in capitals", () => {
    expect(
      describeSaleCartChange({ kind: "unavailable", entryId: "a", name: "PROTEÍNA WHEY", reason: "sold-out" }),
    ).toBe("Proteína whey: ya no tiene stock y se quitará del carrito.");
    expect(
      describeSaleCartChange({ kind: "unavailable", entryId: "a", name: "CrossFit", reason: "inactive" }),
    ).toBe("CrossFit: está desactivado y se quitará del carrito.");
  });
});
