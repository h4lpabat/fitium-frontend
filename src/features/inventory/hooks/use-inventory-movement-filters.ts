import { useMemo, useRef, useState } from "react";

import type {
  InventoryMovementFilters,
  InventoryMovementTypeFilter,
} from "@/features/inventory/types/inventory.type";
import { toCalendarDate } from "@/features/inventory/utils/inventory";
import { getInventoryMovementFilterSignature } from "@/features/inventory/utils/inventory-movement-list";

/** Filter selections of the movements list and their API equivalent. */
export function useInventoryMovementFilters() {
  const [productFilter, setProductFilter] = useState("all");
  const [typeFilter, setTypeFilter] =
    useState<InventoryMovementTypeFilter>("all");
  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);

  const filters = useMemo<InventoryMovementFilters>(
    () => ({
      productId: productFilter === "all" ? undefined : productFilter,
      type: typeFilter === "all" ? undefined : typeFilter,
      startDate: startDate ? toCalendarDate(startDate) : undefined,
      endDate: endDate ? toCalendarDate(endDate) : undefined,
    }),
    [productFilter, typeFilter, startDate, endDate],
  );

  const filterSignature = getInventoryMovementFilterSignature(filters);

  const hasFilters =
    productFilter !== "all" ||
    typeFilter !== "all" ||
    startDate !== undefined ||
    endDate !== undefined;

  const filtersHeadingRef = useRef<HTMLHeadingElement>(null);

  function clearFilters() {
    setProductFilter("all");
    setTypeFilter("all");
    setStartDate(undefined);
    setEndDate(undefined);
    // The "Limpiar filtros" buttons unmount once no filter is active: move
    // focus to the filters heading so it does not fall back to <body>.
    filtersHeadingRef.current?.focus();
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
    filterSignature,
    hasFilters,
    filtersHeadingRef,
    clearFilters,
  };
}
