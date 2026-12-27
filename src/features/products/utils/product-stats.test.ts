import { describe, expect, it } from "vitest";

import type { ProductWithCategoryRow } from "@/features/products/types/product.type";

import {
  filterProductsByAvailability,
  filterProductsByCategory,
  getInventoryValue,
  getProductAvailabilityOptions,
} from "./product-stats";

function buildProduct(
  overrides: Partial<ProductWithCategoryRow>,
): ProductWithCategoryRow {
  return {
    id: "prod-1",
    name: "Proteína whey",
    price: 1000,
    stock: 10,
    isActive: true,
    category: { id: "cat-1", name: "Suplementos" },
    ...overrides,
  };
}

describe("getInventoryValue", () => {
  it("adds price by stock of the active products only", () => {
    expect(getInventoryValue([])).toBe(0);
    expect(
      getInventoryValue([
        buildProduct({ id: "p1", price: 1000, stock: 10 }),
        buildProduct({ id: "p2", price: 500, stock: 2 }),
        buildProduct({ id: "p3", price: 9999, stock: 1, isActive: false }),
      ]),
    ).toBe(1000 * 10 + 500 * 2);
  });
});

describe("product availability", () => {
  const rows = [
    buildProduct({ id: "p1", stock: 5 }),
    buildProduct({ id: "p2", stock: 6 }),
    buildProduct({ id: "p3", stock: 0 }),
    buildProduct({ id: "p4", stock: 1, isActive: false }),
  ];

  it("counts what each filter shows, with an inclusive low stock threshold", () => {
    const options = getProductAvailabilityOptions(rows);

    expect(options.map(({ label, count }) => [label, count])).toEqual([
      ["Todos", 4],
      ["Stock bajo", 2],
      ["Inactivos", 1],
    ]);
    for (const { value, count } of options) {
      expect(filterProductsByAvailability(rows, value)).toHaveLength(count);
    }
  });

  it("leaves inactive products out of the low stock ones", () => {
    expect(
      filterProductsByAvailability(rows, "low-stock").map((row) => row.id),
    ).toEqual(["p1", "p3"]);
  });
});

describe("filterProductsByCategory", () => {
  const rows = [
    buildProduct({ id: "p1" }),
    buildProduct({ id: "p2", category: { id: "cat-2", name: "Ropa" } }),
  ];

  it("returns the same rows when every category is selected", () => {
    expect(filterProductsByCategory(rows, "all")).toBe(rows);
  });

  it("keeps only the rows of the selected category", () => {
    expect(filterProductsByCategory(rows, "cat-2").map((row) => row.id)).toEqual(
      ["p2"],
    );
  });
});
