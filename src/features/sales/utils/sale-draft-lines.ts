import z from "zod";

import type { SaleCartLine, SaleCatalogEntry } from "../types/sale-cart";
import { getSaleEntryMaxQuantity } from "./sale-catalog";

const persistedEntrySchema = z.object({
  id: z.string().min(1),
  sourceId: z.string().min(1),
  name: z.string(),
  price: z.number(),
  kind: z.enum(["product", "plan"]),
  categoryId: z.string(),
  categoryName: z.string(),
  stock: z.number().nullable(),
  detail: z.string(),
  searchText: z.string(),
});

const persistedLineSchema = z.object({
  entry: persistedEntrySchema,
  quantity: z.number(),
});

/**
 * Repairs a stored draft: drops malformed lines, repeated entries and any
 * plan after the first; quantities become whole units between 1 and the
 * known stock (always 1 for a plan).
 */
export function normalizePersistedSaleLines(storedLines: unknown): SaleCartLine[] {
  if (!Array.isArray(storedLines)) {
    return [];
  }

  const seenEntryIds = new Set<string>();
  let hasPlan = false;

  return storedLines.flatMap((storedLine) => {
    const parsedLine = persistedLineSchema.safeParse(storedLine);

    if (!parsedLine.success || seenEntryIds.has(parsedLine.data.entry.id)) {
      return [];
    }

    const { entry, quantity } = parsedLine.data;
    const maxQuantity = getSaleEntryMaxQuantity(entry);

    if (maxQuantity <= 0 || (entry.kind === "plan" && hasPlan)) {
      return [];
    }

    seenEntryIds.add(entry.id);
    hasPlan ||= entry.kind === "plan";
    const wholeQuantity = Number.isFinite(quantity) ? Math.floor(quantity) : 1;

    return [{ entry, quantity: Math.min(Math.max(1, wholeQuantity), maxQuantity) }];
  });
}

export function addEntryToLines(
  lines: SaleCartLine[],
  entry: SaleCatalogEntry,
): SaleCartLine[] {
  const maxQuantity = getSaleEntryMaxQuantity(entry);
  const hasAnotherPlan =
    entry.kind === "plan" && lines.some((line) => line.entry.kind === "plan");

  if (maxQuantity <= 0 || hasAnotherPlan) {
    return lines;
  }

  const existingLine = lines.find((line) => line.entry.id === entry.id);

  if (!existingLine) {
    return [...lines, { entry, quantity: 1 }];
  }

  return changeLineQuantity(lines, entry.id, 1);
}

export function changeLineQuantity(
  lines: SaleCartLine[],
  entryId: string,
  quantityChange: number,
): SaleCartLine[] {
  return lines.map((line) => {
    if (line.entry.id !== entryId) {
      return line;
    }

    const nextQuantity = line.quantity + quantityChange;
    const isWithinLimits =
      nextQuantity >= 1 && nextQuantity <= getSaleEntryMaxQuantity(line.entry);

    return isWithinLimits ? { ...line, quantity: nextQuantity } : line;
  });
}
