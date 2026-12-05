import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { getInventoryMovements } from "@/features/inventory/api/inventory.api";
import type { InventoryMovementFilters } from "@/features/inventory/types/inventory.type";
import { queryKeys } from "@/shared/api/query-keys";

/**
 * Inventory movements for the given filters. Keeps the previous list visible
 * while new filters load and never retries automatically.
 */
export function useInventoryMovementsQuery(filters: InventoryMovementFilters) {
  return useQuery({
    queryKey: queryKeys.inventory.movements(filters),
    queryFn: () => getInventoryMovements(filters),
    retry: false,
    placeholderData: keepPreviousData,
  });
}
