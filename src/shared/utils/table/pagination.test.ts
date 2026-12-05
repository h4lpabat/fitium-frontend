import { describe, expect, it } from "vitest";

import * as pagination from "@/shared/utils/table/pagination";
import { getPageItems } from "@/shared/utils/table/pagination";

// Caracterización de la copia usada por las páginas (category, plans, products,
// inventory-movements, cash-register-history): umbral 5 y ventana de 4 en los bordes.
describe("getPageItems", () => {
  it.each([
    [1, 1, [1]],
    [1, 3, [1, 2, 3]],
    [4, 5, [1, 2, 3, 4, 5]],
    [1, 6, [1, 2, 3, 4, "ellipsis", 6]],
    [3, 6, [1, 2, 3, 4, "ellipsis", 6]],
    [4, 6, [1, "ellipsis", 3, 4, 5, 6]],
    [6, 6, [1, "ellipsis", 3, 4, 5, 6]],
    [1, 10, [1, 2, 3, 4, "ellipsis", 10]],
    [3, 10, [1, 2, 3, 4, "ellipsis", 10]],
    [4, 10, [1, "ellipsis", 3, 4, 5, "ellipsis", 10]],
    [5, 10, [1, "ellipsis", 4, 5, 6, "ellipsis", 10]],
    [7, 10, [1, "ellipsis", 6, 7, 8, "ellipsis", 10]],
    [8, 10, [1, "ellipsis", 7, 8, 9, 10]],
    [10, 10, [1, "ellipsis", 7, 8, 9, 10]],
  ])("página %d de %d", (current, total, expected) => {
    expect(getPageItems(current, total)).toEqual(expected);
  });

  it("devuelve lista vacía sin páginas", () => {
    expect(getPageItems(1, 0)).toEqual([]);
  });
});

describe("API del módulo", () => {
  it("no expone alias duplicados de getPageItems (M9)", () => {
    expect(Object.keys(pagination)).toEqual(["getPageItems"]);
  });
});
