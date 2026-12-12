import type { MembershipPlan } from "@/features/membership-plans";
import type { ProductWithCategoryRow } from "@/features/products";
import { formatDisplayName } from "@/shared/utils/display-text";
import { formatCurrency } from "@/shared/utils/format";

import type { SaleCartLine, SaleCatalogEntry } from "../types/sale-cart";
import { getSaleCartTotal } from "./sale-cart";
import { toPlanCatalogEntry, toProductCatalogEntry } from "./sale-catalog";

export type SaleEntryUnavailableReason = "removed" | "inactive" | "sold-out";

/** What changed on the server since the entry was put in the cart. */
export type SaleCartChange =
  | {
      kind: "price-changed";
      entryId: string;
      name: string;
      previousPrice: number;
      currentPrice: number;
    }
  | {
      kind: "stock-reduced";
      entryId: string;
      name: string;
      requestedQuantity: number;
      availableQuantity: number;
    }
  | {
      kind: "unavailable";
      entryId: string;
      name: string;
      reason: SaleEntryUnavailableReason;
    };

export type SaleCartReview = {
  /** The cart rebuilt with the server data: what would be sold now. */
  currentLines: SaleCartLine[];
  /** Total of `currentLines` with the server's current prices. */
  currentTotal: number;
  /** Every difference the cashier must see before charging. */
  changes: SaleCartChange[];
};

type LineReview = {
  currentLine: SaleCartLine | null;
  changes: SaleCartChange[];
};

function findCurrentEntry(
  entry: SaleCatalogEntry,
  productsById: ReadonlyMap<string, ProductWithCategoryRow>,
  plansById: ReadonlyMap<string, MembershipPlan>,
): SaleCatalogEntry | SaleEntryUnavailableReason {
  if (entry.kind === "product") {
    const product = productsById.get(entry.sourceId);

    if (!product) return "removed";
    if (!product.isActive) return "inactive";
    if (product.stock <= 0) return "sold-out";
    return toProductCatalogEntry(product);
  }

  const plan = plansById.get(entry.sourceId);

  if (!plan) return "removed";
  if (!plan.status) return "inactive";
  return toPlanCatalogEntry(plan);
}

function reviewLine(
  { entry, quantity }: SaleCartLine,
  productsById: ReadonlyMap<string, ProductWithCategoryRow>,
  plansById: ReadonlyMap<string, MembershipPlan>,
): LineReview {
  const currentEntry = findCurrentEntry(entry, productsById, plansById);
  const { id: entryId, name } = entry;

  if (typeof currentEntry === "string") {
    return {
      currentLine: null,
      changes: [{ kind: "unavailable", entryId, name, reason: currentEntry }],
    };
  }

  const changes: SaleCartChange[] = [];

  if (currentEntry.price !== entry.price) {
    changes.push({
      kind: "price-changed",
      entryId,
      name,
      previousPrice: entry.price,
      currentPrice: currentEntry.price,
    });
  }

  const availableQuantity = currentEntry.stock ?? quantity;

  if (currentEntry.kind === "product" && availableQuantity < quantity) {
    changes.push({
      kind: "stock-reduced",
      entryId,
      name,
      requestedQuantity: quantity,
      availableQuantity,
    });
  }

  return {
    currentLine: { entry: currentEntry, quantity: Math.min(quantity, availableQuantity) },
    changes,
  };
}

/**
 * Compares the draft cart (prices and stock from when it was built) with the
 * products and plans just read from the server. The server charges its
 * current prices, so the total to collect is always `currentTotal`; any
 * change must be shown and accepted before charging.
 */
export function reviewSaleCartAgainstCatalog(
  lines: readonly SaleCartLine[],
  products: readonly ProductWithCategoryRow[],
  plans: readonly MembershipPlan[],
): SaleCartReview {
  const productsById = new Map(products.map((product) => [product.id, product]));
  const plansById = new Map(plans.map((plan) => [plan.id, plan]));
  const lineReviews = lines.map((line) => reviewLine(line, productsById, plansById));
  const currentLines = lineReviews.flatMap((lineReview) =>
    lineReview.currentLine ? [lineReview.currentLine] : [],
  );

  return {
    currentLines,
    currentTotal: getSaleCartTotal(currentLines),
    changes: lineReviews.flatMap((lineReview) => lineReview.changes),
  };
}

const UNAVAILABLE_REASON_TEXT: Record<SaleEntryUnavailableReason, string> = {
  removed: "ya no existe",
  inactive: "está desactivado",
  "sold-out": "ya no tiene stock",
};

/** One sentence per change, for the notice on the charge screen. */
export function describeSaleCartChange(change: SaleCartChange): string {
  switch (change.kind) {
    case "price-changed":
      return `${formatDisplayName(change.name)}: el precio cambió de ${formatCurrency(change.previousPrice)} a ${formatCurrency(change.currentPrice)}.`;
    case "stock-reduced": {
      const units = change.availableQuantity === 1 ? "unidad" : "unidades";
      const verb = change.availableQuantity === 1 ? "queda" : "quedan";

      return `${formatDisplayName(change.name)}: solo ${verb} ${change.availableQuantity} ${units} (tenías ${change.requestedQuantity} en el carrito).`;
    }
    case "unavailable":
      return `${formatDisplayName(change.name)}: ${UNAVAILABLE_REASON_TEXT[change.reason]} y se quitará del carrito.`;
  }
}
