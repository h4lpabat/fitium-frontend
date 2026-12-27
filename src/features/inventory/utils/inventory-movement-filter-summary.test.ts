import { describe, expect, it } from "vitest";

import { getInventoryMovementFilterSummary } from "./inventory-movement-filter-summary";

const products = [{ id: "product-1", name: "agua" }];

describe("getInventoryMovementFilterSummary", () => {
  it("says that everything is shown without filters", () => {
    expect(
      getInventoryMovementFilterSummary({
        products,
        productFilter: "all",
        typeFilter: "all",
      }),
    ).toBe("Todos los movimientos");
  });

  it("joins the product, the type and the dates", () => {
    expect(
      getInventoryMovementFilterSummary({
        products,
        productFilter: "product-1",
        typeFilter: "IN",
        startDate: new Date(2026, 11, 1),
        endDate: new Date(2026, 11, 27),
      }),
    ).toBe("Agua · Entradas · Desde 01 dic 2026 · Hasta 27 dic 2026");
  });

  it("does not hide a product that is not in the list", () => {
    expect(
      getInventoryMovementFilterSummary({
        products: [],
        productFilter: "gone",
        typeFilter: "all",
      }),
    ).toBe("Producto seleccionado");
  });
});
