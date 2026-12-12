import type { PaymentMethodTotal, PaymentsByMethod, StockOverview } from "../types/dashboard";

const integerFormatter = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 });

const percentFormatter = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 2 });

const compactCurrencyFormatter = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  notation: "compact",
  maximumFractionDigits: 1,
});

/** Abbreviated amounts for chart axes: «$ 1,2 M». */
export function formatCompactCurrency(amount: number): string {
  return compactCurrencyFormatter.format(amount);
}

export function formatInteger(value: number): string {
  return integerFormatter.format(value);
}

/** «+12,5 %», «-3 %» or «0 %». */
export function formatPercentChange(value: number): string {
  const formatted = percentFormatter.format(value);

  return value > 0 ? `+${formatted} %` : `${formatted} %`;
}

/** «42,3 %», for shares without sign. */
export function formatPercentage(value: number): string {
  return `${percentFormatter.format(value)} %`;
}

/** Indices of the x-axis labels that fit; always the first and the last. */
export function pickLabelIndices(count: number, maxLabels = 5): number[] {
  if (count <= 0) return [];
  if (count <= maxLabels) {
    return Array.from({ length: count }, (_, index) => index);
  }

  const indices = new Set<number>();
  for (let slot = 0; slot < maxLabels; slot += 1) {
    indices.add(Math.round((slot * (count - 1)) / (maxLabels - 1)));
  }

  return [...indices].sort((first, second) => first - second);
}

const NICE_STEPS = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];

/** Rounds a chart maximum up to a readable value. */
export function niceMax(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 1;

  const magnitude = 10 ** Math.floor(Math.log10(value));
  const step = NICE_STEPS.find((candidate) => value / magnitude <= candidate) ?? 10;

  return step * magnitude;
}

/** Height (0–100 %) of a value inside a chart. */
export function toChartHeight(value: number, max: number): number {
  if (!Number.isFinite(value) || value <= 0 || max <= 0) return 0;

  return Math.min(100, (value / max) * 100);
}

/**
 * Products to restock that did not fit in the list. The list holds
 * out-of-stock AND low-stock products, while `lowStockCount` excludes the
 * out-of-stock ones, so both counts add up.
 */
export function countHiddenRestockProducts(stock: StockOverview): number {
  return Math.max(0, stock.outOfStockCount + stock.lowStockCount - stock.lowStock.length);
}

/**
 * Card is no longer offered when charging, but historical card payments are
 * real money: show the card row only when it has an amount.
 */
export function getVisiblePaymentMethods(payments: PaymentsByMethod): PaymentMethodTotal[] {
  return payments.methods.filter(
    (paymentMethod) => paymentMethod.method !== "CARD" || paymentMethod.amount > 0,
  );
}
