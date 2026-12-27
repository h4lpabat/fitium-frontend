import { queryKeys } from "@/shared/api/query-keys";

export const INVENTORY_MOVEMENTS_QUERY_KEY = queryKeys.inventory.all;

export type InventoryMovementType =
  | "IN"
  | "SALE"
  | "ADJUSTMENT"
  | "CANCELLATION";

export type InventoryMovementSummary = {
  id: string;
  productId: string;
  quantity: number;
  type: InventoryMovementType;
  createdAt?: string | null;
};

export type InventoryMovementRow = InventoryMovementSummary & {
  productName: string;
};

/** Movement type selected in the list filter; `"all"` means no type filter. */
export type InventoryMovementTypeFilter = InventoryMovementType | "all";

/** What is asked to the server; the type is filtered on the loaded list. */
export type InventoryMovementFilters = {
  productId?: string;
  startDate?: string;
  endDate?: string;
};
