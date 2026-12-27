import { useMemo, useState } from "react";

import { INVENTORY_MOVEMENTS_TITLE_ID } from "@/features/inventory/components/inventory-movement-heading-ids";
import type {
  InventoryMovementFilters,
  InventoryMovementTypeFilter,
} from "@/features/inventory/types/inventory.type";
import { toCalendarDate } from "@/features/inventory/utils/inventory";
import { getInventoryMovementFilterSignature } from "@/features/inventory/utils/inventory-movement-list";

/**
 * Filter selections of the movements list. Product and dates are asked to the
 * server (`filters`); the type is applied on the loaded list, because its
 * options show how many movements there are of every type.
 */
export function useInventoryMovementFilters() {
  const [productFilter, setProductFilter] = useState("all");
  const [typeFilter, setTypeFilter] =
    useState<InventoryMovementTypeFilter>("all");
  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);

  const filters = useMemo<InventoryMovementFilters>(
    () => ({
      productId: productFilter === "all" ? undefined : productFilter,
      startDate: startDate ? toCalendarDate(startDate) : undefined,
      endDate: endDate ? toCalendarDate(endDate) : undefined,
    }),
    [productFilter, startDate, endDate],
  );
  const hasServerFilters = Object.values(filters).some(Boolean);

  function clearFilters() {
    setProductFilter("all");
    setTypeFilter("all");
    setStartDate(undefined);
    setEndDate(undefined);
    // The "Limpiar filtros" buttons unmount once no filter is active: move
    // focus to the list heading so it does not fall back to <body>.
    document.getElementById(INVENTORY_MOVEMENTS_TITLE_ID)?.focus();
  }

  return {
    productFilter,
    setProductFilter,
    typeFilter,
    setTypeFilter,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    filters,
    filterSignature: getInventoryMovementFilterSignature(filters),
    activeDateCount: [startDate, endDate].filter(Boolean).length,
    hasServerFilters,
    hasFilters: hasServerFilters || typeFilter !== "all",
    clearFilters,
  };
}
