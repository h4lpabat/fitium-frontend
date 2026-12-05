import { describe, expect, it } from "vitest";

import type { ProductWithCategoryRow } from "@/features/products/types/product.type";

import { filterProductsByCategory, getProductStats } from "./product-stats";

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

describe("getProductStats", () => {
  it("returns zeros for an empty catalog", () => {
    expect(getProductStats([])).toEqual({
      productCount: 0,
      categoryCount: 0,
      inventoryValue: 0,
      lowStockCount: 0,
    });
  });

  it("counts every product and distinct category but values only active ones", () => {
    const rows = [
      buildProduct({ id: "p1", price: 1000, stock: 10 }),
      buildProduct({
        id: "p2",
        price: 500,
        stock: 2,
        category: { id: "cat-2", name: "Ropa" },
      }),
      buildProduct({ id: "p3", price: 9999, stock: 1, isActive: false }),
    ];

    expect(getProductStats(rows)).toEqual({
      productCount: 3,
      categoryCount: 2,
      inventoryValue: 1000 * 10 + 500 * 2,
      lowStockCount: 1,
    });
  });

  it("treats the low stock threshold as inclusive", () => {
    const rows = [
      buildProduct({ id: "p1", stock: 5 }),
      buildProduct({ id: "p2", stock: 6 }),
      buildProduct({ id: "p3", stock: 0 }),
    ];

    expect(getProductStats(rows).lowStockCount).toBe(2);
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
