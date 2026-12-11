import z from "zod";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { useAuthStore } from "@/features/auth";

import type { SaleCartLine, SaleCatalogEntry } from "../types/sale-cart";
import { getSaleEntryMaxQuantity } from "../utils/sale-catalog";

export const SALE_DRAFT_STORAGE_KEY = "fitium:sale-draft";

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

const persistedDraftSchema = z.object({
  lines: z.unknown(),
  ownerUserId: z.string().nullable().optional(),
  draftId: z.string().nullable().optional(),
});

function getCurrentUserId(): string | null {
  return useAuthStore.getState().user?.id ?? null;
}

function addEntryToLines(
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

function changeLineQuantity(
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

type SaleDraftState = {
  lines: SaleCartLine[];
  /** User who built the cart: another user never sees it. */
  ownerUserId: string | null;
  /** Id of this cart (new for each cart): tells it from one started later. */
  draftId: string | null;
  addEntry: (entry: SaleCatalogEntry) => void;
  increaseQuantity: (entryId: string) => void;
  decreaseQuantity: (entryId: string) => void;
  removeEntry: (entryId: string) => void;
  /** Replaces the cart (e.g. with the server's current prices and stock). */
  replaceLines: (lines: SaleCartLine[]) => void;
  clear: () => void;
};

/**
 * Draft of the sale being built. It lives outside the pages so the cart
 * survives going from `/ventas/nueva` to `/ventas/nueva/cobrar` (and a reload
 * of the tab): it is kept in `sessionStorage` and cleared when the sale is
 * cancelled or registered. Prices kept here are only a reference: the charge
 * screen re-reads them from the server before charging.
 */
const useSaleDraftStore = create<SaleDraftState>()(
  persist(
    (set) => ({
      lines: [],
      ownerUserId: null,
      draftId: null,
      addEntry: (entry) =>
        set((state) => ({
          lines: addEntryToLines(state.lines, entry),
          ownerUserId: getCurrentUserId(),
          draftId: state.draftId ?? crypto.randomUUID(),
        })),
      increaseQuantity: (entryId) =>
        set((state) => ({ lines: changeLineQuantity(state.lines, entryId, 1) })),
      decreaseQuantity: (entryId) =>
        set((state) => ({ lines: changeLineQuantity(state.lines, entryId, -1) })),
      removeEntry: (entryId) =>
        set((state) => ({
          lines: state.lines.filter((line) => line.entry.id !== entryId),
        })),
      replaceLines: (lines) =>
        set((state) => ({
          lines: normalizePersistedSaleLines(lines),
          ownerUserId: getCurrentUserId(),
          draftId: state.draftId ?? crypto.randomUUID(),
        })),
      clear: () => set({ lines: [], ownerUserId: null, draftId: null }),
    }),
    {
      name: SALE_DRAFT_STORAGE_KEY,
      storage: createJSONStorage(() => sessionStorage),
      partialize: (state) => ({
        lines: state.lines,
        ownerUserId: state.ownerUserId,
        draftId: state.draftId,
      }),
      merge: (persistedState, currentState) => {
        const parsedState = persistedDraftSchema.safeParse(persistedState);

        return parsedState.success
          ? {
              ...currentState,
              lines: normalizePersistedSaleLines(parsedState.data.lines),
              ownerUserId: parsedState.data.ownerUserId ?? null,
              draftId: parsedState.data.draftId ?? null,
            }
          : currentState;
      },
    },
  ),
);

/** Empties the draft (cancel, sale registered, logout, between tests). */
export function resetSaleDraft() {
  useSaleDraftStore.setState({ lines: [], ownerUserId: null, draftId: null });
}

/**
 * Empties the cart only if it is still the one that was sent: a cart the
 * cashier started after sending is kept.
 */
export function resetSaleDraftIfSent(sentDraftId: string | null | undefined) {
  if (sentDraftId && useSaleDraftStore.getState().draftId === sentDraftId) {
    resetSaleDraft();
  }
}

export { useSaleDraftStore };
export type { SaleDraftState };
