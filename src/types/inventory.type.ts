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

export type InventoryMovementFilters = {
  productId?: string;
  type?: InventoryMovementType;
  startDate?: string;
  endDate?: string;
};
