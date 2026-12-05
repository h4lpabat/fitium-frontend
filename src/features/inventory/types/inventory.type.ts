export const INVENTORY_MOVEMENTS_QUERY_KEY = ["inventory-movements"] as const;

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

export type InventoryMovementFilters = {
  productId?: string;
  type?: InventoryMovementType;
  startDate?: string;
  endDate?: string;
};
