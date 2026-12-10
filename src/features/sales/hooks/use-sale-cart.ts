import { useCallback, useMemo } from "react";

import { useSaleDraftStore } from "../store/sale-draft-store";
import { getSaleCartTotal, getSaleCartUnitCount, getSalePlanLine } from "../utils/sale-cart";

/**
 * Cart of the sale being built (persisted draft). The total here uses the
 * prices known when each entry was added; the charge screen re-reads them.
 */
export function useSaleCart() {
  const lines = useSaleDraftStore((state) => state.lines);
  const addEntry = useSaleDraftStore((state) => state.addEntry);
  const increaseQuantity = useSaleDraftStore((state) => state.increaseQuantity);
  const decreaseQuantity = useSaleDraftStore((state) => state.decreaseQuantity);
  const removeEntry = useSaleDraftStore((state) => state.removeEntry);
  const replaceLines = useSaleDraftStore((state) => state.replaceLines);
  const clear = useSaleDraftStore((state) => state.clear);

  const getQuantityInCart = useCallback(
    (entryId: string) =>
      lines.find((line) => line.entry.id === entryId)?.quantity ?? 0,
    [lines],
  );

  return {
    lines,
    addEntry,
    increaseQuantity,
    decreaseQuantity,
    removeEntry,
    replaceLines,
    clear,
    getQuantityInCart,
    unitCount: useMemo(() => getSaleCartUnitCount(lines), [lines]),
    total: useMemo(() => getSaleCartTotal(lines), [lines]),
    planLine: useMemo(() => getSalePlanLine(lines), [lines]),
    isEmpty: lines.length === 0,
  };
}

export type SaleCartController = ReturnType<typeof useSaleCart>;
