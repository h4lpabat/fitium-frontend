import { describe, expect, it } from "vitest";

import {
  buildPlanEntry,
  buildPlanRow,
  buildProductEntry,
  buildProductRow,
  PROTEIN_PRODUCT_ID,
  WEEKLY_PLAN_ID,
} from "../test/sale-cart-fixtures";
import {
  ALL_SALE_CATEGORIES,
  SALE_PLANS_CATEGORY_ID,
  buildSaleCatalogEntries,
  filterSaleCatalogEntries,
  getSaleCatalogEntryUnavailableReason,
  getSaleCategories,
  getSaleEntryMaxQuantity,
} from "./sale-catalog";

describe("buildSaleCatalogEntries", () => {
  it("offers only active products and active plans, with stock or duration as detail", () => {
    const entries = buildSaleCatalogEntries(
      [
        buildProductRow(),
        buildProductRow({ id: PROTEIN_PRODUCT_ID, name: "Proteína", isActive: false }),
      ],
      [
        buildPlanRow(),
        buildPlanRow({ id: WEEKLY_PLAN_ID, name: "Semanal", status: false }),
      ],
    );

    expect(entries.map((entry) => entry.name)).toEqual(["Agua", "Plan Mensual"]);
    expect(entries[0]).toMatchObject({
      kind: "product",
      price: 3_000,
      stock: 4,
      detail: "4 unidades disponibles",
    });
    expect(entries[1]).toMatchObject({
      kind: "plan",
      stock: null,
      detail: "1 mes",
      categoryId: SALE_PLANS_CATEGORY_ID,
    });
  });

  it("describes a sold out product and a plan measured in days", () => {
    const [soldOut, dailyPlan] = buildSaleCatalogEntries(
      [buildProductRow({ stock: 0 })],
      [buildPlanRow({ durationMonths: 0, durationDays: 7 })],
    );

    expect(soldOut.detail).toBe("Sin stock");
    expect(dailyPlan.detail).toBe("7 días");
  });
});

describe("getSaleCategories and filterSaleCatalogEntries", () => {
  const entries = [
    buildProductEntry(),
    buildProductEntry({
      id: `product:${PROTEIN_PRODUCT_ID}`,
      name: "Proteína",
      categoryId: "category-supplements",
      categoryName: "Suplementos",
      searchText: "Proteína Suplementos producto",
    }),
    buildPlanEntry(),
  ];

  it("lists every category first, then «Planes» and the product categories by name", () => {
    expect(getSaleCategories(entries).map((category) => category.name)).toEqual([
      "Todas las categorías",
      "Planes",
      "Bebidas",
      "Suplementos",
    ]);
  });

  it("filters by category and by text without accents", () => {
    expect(
      filterSaleCatalogEntries(entries, "proteina", ALL_SALE_CATEGORIES).map(
        (entry) => entry.name,
      ),
    ).toEqual(["Proteína"]);
    expect(
      filterSaleCatalogEntries(entries, "", SALE_PLANS_CATEGORY_ID).map(
        (entry) => entry.name,
      ),
    ).toEqual(["Plan Mensual"]);
  });

  it("matches names stored in capitals whatever the case typed", () => {
    const shoutedEntries = buildSaleCatalogEntries(
      [buildProductRow({ name: "PROTEÍNA WHEY", category: { id: "category-supplements", name: "SUPLEMENTOS" } })],
      [buildPlanRow({ name: "PLAN MENSUAL" })],
    );

    expect(
      filterSaleCatalogEntries(shoutedEntries, "proteína whey", ALL_SALE_CATEGORIES).map((entry) => entry.name),
    ).toEqual(["PROTEÍNA WHEY"]);
    expect(
      filterSaleCatalogEntries(shoutedEntries, "Suplementos", ALL_SALE_CATEGORIES).map((entry) => entry.name),
    ).toEqual(["PROTEÍNA WHEY"]);
    expect(
      filterSaleCatalogEntries(shoutedEntries, "plan mensual", ALL_SALE_CATEGORIES).map((entry) => entry.name),
    ).toEqual(["PLAN MENSUAL"]);
  });
});

describe("getSaleEntryMaxQuantity", () => {
  it("limits products to their stock and plans to one", () => {
    expect(getSaleEntryMaxQuantity(buildProductEntry({ stock: 4 }))).toBe(4);
    expect(getSaleEntryMaxQuantity(buildProductEntry({ stock: -2 }))).toBe(0);
    expect(getSaleEntryMaxQuantity(buildPlanEntry())).toBe(1);
  });
});

describe("getSaleCatalogEntryUnavailableReason", () => {
  it("explains why an entry cannot be added, or returns null", () => {
    const product = buildProductEntry({ stock: 2 });

    expect(getSaleCatalogEntryUnavailableReason(product, 0, false)).toBeNull();
    expect(
      getSaleCatalogEntryUnavailableReason(buildProductEntry({ stock: 0 }), 0, false),
    ).toBe("Sin stock");
    expect(getSaleCatalogEntryUnavailableReason(product, 2, false)).toBe(
      "Ya están en el carrito todas las unidades disponibles",
    );
    expect(getSaleCatalogEntryUnavailableReason(buildPlanEntry(), 0, true)).toBe(
      "Ya hay un plan en el carrito",
    );
  });
});
