import { describe, expect, it } from "vitest";

import { queryKeys } from "@/shared/api/query-keys";
import {
  CASH_REGISTER_HISTORY_QUERY_KEY,
  OPEN_CASH_REGISTER_QUERY_KEY,
} from "@/features/cash-register/types/cash-register.type";
import { INVENTORY_MOVEMENTS_QUERY_KEY } from "@/features/inventory/types/inventory.type";
import { PRODUCTS_QUERY_KEY } from "@/features/products/types/product.type";

// Deben ser idénticas a las claves que usa el código actual para que migrar no
// cambie la invalidación de caché.
describe("queryKeys", () => {
  it("categories y plans", () => {
    expect(queryKeys.categories.all).toEqual(["categories"]);
    expect(queryKeys.plans.all).toEqual(["plans"]);
  });

  it("products e inventory coinciden con las constantes existentes", () => {
    expect(queryKeys.products.all).toBe(PRODUCTS_QUERY_KEY);
    // Misma referencia: una sola fuente de verdad.
    expect(queryKeys.inventory.movements()).toBe(INVENTORY_MOVEMENTS_QUERY_KEY);
    expect(queryKeys.inventory.movements({ productId: "p1" })).toEqual([
      ...INVENTORY_MOVEMENTS_QUERY_KEY,
      { productId: "p1" },
    ]);
  });

  it("cash-registers coincide con las constantes existentes", () => {
    expect(queryKeys.cashRegisters.all).toEqual(["cash-registers"]);
    expect(queryKeys.cashRegisters.open()).toBe(OPEN_CASH_REGISTER_QUERY_KEY);
    expect(queryKeys.cashRegisters.history()).toBe(
      CASH_REGISTER_HISTORY_QUERY_KEY,
    );
    expect(queryKeys.cashRegisters.detail("abc")).toEqual([
      "cash-registers",
      "detail",
      "abc",
    ]);
  });
});
