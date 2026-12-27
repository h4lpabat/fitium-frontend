import z from "zod";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { useAuthStore } from "@/features/auth";
import { createUniqueId } from "@/shared/utils/create-unique-id";

import type { SaleCartLine, SaleCatalogEntry } from "../types/sale-cart";
import {
  addEntryToLines,
  changeLineQuantity,
  normalizePersistedSaleLines,
} from "../utils/sale-draft-lines";

export { normalizePersistedSaleLines };

export const SALE_DRAFT_STORAGE_KEY = "fitium:sale-draft";

const persistedDraftSchema = z.object({
  lines: z.unknown(),
  ownerUserId: z.string().nullable().optional(),
  draftId: z.string().nullable().optional(),
});

function getCurrentUserId(): string | null {
  return useAuthStore.getState().user?.id ?? null;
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
          draftId: state.draftId ?? createUniqueId(),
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
          draftId: state.draftId ?? createUniqueId(),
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
