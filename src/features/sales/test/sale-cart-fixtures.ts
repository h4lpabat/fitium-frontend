import type { MembershipPlan } from "@/features/membership-plans";
import type { ProductWithCategoryRow } from "@/features/products";

import type { SaleCartLine, SaleCatalogEntry } from "../types/sale-cart";

/** Test fixtures: catalog rows as `GET /products` and `GET /membership-plans` send them. */
export const WATER_PRODUCT_ID = "0b8f8a52-6a4c-4bd2-9a57-9f5b0f6f0a01";
export const PROTEIN_PRODUCT_ID = "0b8f8a52-6a4c-4bd2-9a57-9f5b0f6f0a02";
export const MONTHLY_PLAN_ID = "5d1e2f3a-4b5c-4d6e-8f7a-9b0c1d2e3f01";
export const WEEKLY_PLAN_ID = "5d1e2f3a-4b5c-4d6e-8f7a-9b0c1d2e3f02";

export function buildProductRow(
  overrides: Partial<ProductWithCategoryRow> = {},
): ProductWithCategoryRow {
  return {
    id: WATER_PRODUCT_ID,
    name: "Agua",
    price: 3_000,
    stock: 4,
    isActive: true,
    category: { id: "category-drinks", name: "Bebidas" },
    ...overrides,
  };
}

export function buildPlanRow(
  overrides: Partial<MembershipPlan> = {},
): MembershipPlan {
  return {
    id: MONTHLY_PLAN_ID,
    name: "Plan Mensual",
    price: 80_000,
    status: true,
    durationDays: 0,
    durationMonths: 1,
    ...overrides,
  };
}

export function buildProductEntry(
  overrides: Partial<SaleCatalogEntry> = {},
): SaleCatalogEntry {
  return {
    id: `product:${WATER_PRODUCT_ID}`,
    sourceId: WATER_PRODUCT_ID,
    name: "Agua",
    price: 3_000,
    kind: "product",
    categoryId: "category-drinks",
    categoryName: "Bebidas",
    stock: 4,
    detail: "4 unidades disponibles",
    searchText: "Agua Bebidas producto",
    ...overrides,
  };
}

export function buildPlanEntry(
  overrides: Partial<SaleCatalogEntry> = {},
): SaleCatalogEntry {
  return {
    id: `plan:${MONTHLY_PLAN_ID}`,
    sourceId: MONTHLY_PLAN_ID,
    name: "Plan Mensual",
    price: 80_000,
    kind: "plan",
    categoryId: "__plans__",
    categoryName: "Planes",
    stock: null,
    detail: "1 mes",
    searchText: "Plan Mensual plan membresia membresía",
    ...overrides,
  };
}

export function buildCartLine(
  entry: SaleCatalogEntry,
  quantity = 1,
): SaleCartLine {
  return { entry, quantity };
}
