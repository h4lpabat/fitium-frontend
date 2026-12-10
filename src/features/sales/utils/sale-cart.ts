import type { SaleCartLine, SaleCreateLine } from "../types/sale-cart";

export function getSaleCartTotal(lines: readonly SaleCartLine[]): number {
  return lines.reduce(
    (total, line) => total + line.entry.price * line.quantity,
    0,
  );
}

export function getSaleCartUnitCount(lines: readonly SaleCartLine[]): number {
  return lines.reduce((unitCount, line) => unitCount + line.quantity, 0);
}

/** The plan line of the cart, if any (the server accepts one per sale). */
export function getSalePlanLine(
  lines: readonly SaleCartLine[],
): SaleCartLine | null {
  return lines.find((line) => line.entry.kind === "plan") ?? null;
}

/**
 * Cart as the `items` of `POST /sales/*`: ids and quantities only. Prices and
 * totals are never sent; the server reads its current prices.
 */
export function buildSaleCreateLines(
  lines: readonly SaleCartLine[],
): SaleCreateLine[] {
  return lines.map((line) =>
    line.entry.kind === "product"
      ? { productId: line.entry.sourceId, quantity: line.quantity }
      : { planId: line.entry.sourceId, quantity: 1 },
  );
}
