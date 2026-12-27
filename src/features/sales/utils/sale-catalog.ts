import type { MembershipPlan } from "@/features/membership-plans";
import type { ProductWithCategoryRow } from "@/features/products";
import { matchesSearch } from "@/shared/utils/table/search-filter";

import type { SaleCatalogEntry, SaleCategoryOption } from "../types/sale-cart";

/** Category option that shows the whole catalog. */
export const ALL_SALE_CATEGORIES = "all";

/** Pseudo category grouping the membership plans. */
export const SALE_PLANS_CATEGORY_ID = "__plans__";

const SALE_PLANS_CATEGORY_NAME = "Planes";

export const SOLD_OUT_REASON = "Sin stock";

export function formatProductStock(stock: number): string {
  if (stock <= 0) {
    return SOLD_OUT_REASON;
  }

  return `${stock} ${stock === 1 ? "unidad disponible" : "unidades disponibles"}`;
}

export function formatPlanDuration(
  plan: Pick<MembershipPlan, "durationDays" | "durationMonths">,
): string {
  if (plan.durationMonths > 0) {
    return plan.durationMonths === 1 ? "1 mes" : `${plan.durationMonths} meses`;
  }

  if (plan.durationDays > 0) {
    return plan.durationDays === 1 ? "1 día" : `${plan.durationDays} días`;
  }

  return "Plan de membresía";
}

export function toProductCatalogEntry(
  product: ProductWithCategoryRow,
): SaleCatalogEntry {
  return {
    id: `product:${product.id}`,
    sourceId: product.id,
    name: product.name,
    price: product.price,
    kind: "product",
    categoryId: product.category.id,
    categoryName: product.category.name,
    stock: product.stock,
    detail: formatProductStock(product.stock),
    searchText: [product.name, product.category.name, "producto"].join(" "),
  };
}

export function toPlanCatalogEntry(plan: MembershipPlan): SaleCatalogEntry {
  return {
    id: `plan:${plan.id}`,
    sourceId: plan.id,
    name: plan.name,
    price: plan.price,
    kind: "plan",
    categoryId: SALE_PLANS_CATEGORY_ID,
    categoryName: SALE_PLANS_CATEGORY_NAME,
    stock: null,
    detail: formatPlanDuration(plan),
    searchText: [plan.name, "plan", "membresia", "membresía"].join(" "),
  };
}

/**
 * Active products and active plans as one sellable catalog. The server rejects
 * selling an inactive product (`SALE_PRODUCT_INACTIVE`) or plan
 * (`SALE_PLAN_INACTIVE`), so they are not offered.
 */
export function buildSaleCatalogEntries(
  products: readonly ProductWithCategoryRow[],
  plans: readonly MembershipPlan[],
): SaleCatalogEntry[] {
  return [
    ...products.filter((product) => product.isActive).map(toProductCatalogEntry),
    ...plans.filter((plan) => plan.status).map(toPlanCatalogEntry),
  ];
}

/** Filter options: every category, «Planes» and the product categories by name. */
export function getSaleCategories(
  entries: readonly SaleCatalogEntry[],
): SaleCategoryOption[] {
  const productCategoryNames = new Map<string, string>();

  for (const entry of entries) {
    if (entry.kind === "product") {
      productCategoryNames.set(entry.categoryId, entry.categoryName);
    }
  }

  const productCategories = [...productCategoryNames.entries()]
    .map(([id, name]) => ({ id, name }))
    .sort((first, second) => first.name.localeCompare(second.name, "es"));
  const hasPlans = entries.some((entry) => entry.kind === "plan");

  return [
    { id: ALL_SALE_CATEGORIES, name: "Todas las categorías" },
    ...(hasPlans ? [{ id: SALE_PLANS_CATEGORY_ID, name: SALE_PLANS_CATEGORY_NAME }] : []),
    ...productCategories,
  ];
}

export function filterSaleCatalogEntries(
  entries: readonly SaleCatalogEntry[],
  search: string,
  categoryId: string,
): SaleCatalogEntry[] {
  return entries.filter(
    (entry) =>
      (categoryId === ALL_SALE_CATEGORIES || entry.categoryId === categoryId) &&
      matchesSearch(entry.searchText, search),
  );
}

/**
 * Most units the cart may hold: the known stock for a product, one for a plan
 * (the server accepts a single plan line, quantity 1).
 */
export function getSaleEntryMaxQuantity(entry: SaleCatalogEntry): number {
  return entry.kind === "product" ? Math.max(0, entry.stock ?? 0) : 1;
}

/** Why the entry cannot be added right now (shown and announced), or `null`. */
export function getSaleCatalogEntryUnavailableReason(
  entry: SaleCatalogEntry,
  quantityInCart: number,
  isPlanInCart: boolean,
): string | null {
  const maxQuantity = getSaleEntryMaxQuantity(entry);

  if (maxQuantity <= 0) {
    return SOLD_OUT_REASON;
  }

  if (entry.kind === "plan" && isPlanInCart) {
    return "Ya hay un plan en el carrito";
  }

  if (quantityInCart >= maxQuantity) {
    return "Ya están en el carrito todas las unidades disponibles";
  }

  return null;
}
