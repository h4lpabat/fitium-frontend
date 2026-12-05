import { getApiErrorMessage, http, type ApiResponse } from "@/shared/api/http";
import type {
  InventoryMovementFilters,
  InventoryMovementSummary,
} from "@/features/inventory/types/inventory.type";

export type CreateInventoryAdjustmentInput = {
  productId: string;
  /** Stock final deseado; el backend calcula el delta contra el stock real. */
  targetStock: number;
};

export type CreateInventoryEntryInput = {
  productId: string;
  quantity: number;
};

export type CreateInventoryMovementOutput = {
  id: string;
  productId: string;
  quantity: number;
  type: string;
  userId: string;
  saleId?: string;
};

async function postInventoryMovement(
  path: string,
  input: object,
): Promise<CreateInventoryMovementOutput> {
  const response = await http.post<ApiResponse<CreateInventoryMovementOutput>>(
    path,
    input,
  );

  return response.data.data;
}

export function createInventoryAdjustment(
  input: CreateInventoryAdjustmentInput,
): Promise<CreateInventoryMovementOutput> {
  return postInventoryMovement("/inventory-movements/adjustment", input);
}

export function createInventoryEntry(
  input: CreateInventoryEntryInput,
): Promise<CreateInventoryMovementOutput> {
  return postInventoryMovement("/inventory-movements/in", input);
}

export async function getInventoryMovements(
  filters: InventoryMovementFilters = {},
): Promise<InventoryMovementSummary[]> {
  const response = await http.get<ApiResponse<InventoryMovementSummary[]>>(
    "/inventory-movements",
    { params: filters },
  );

  return response.data.data;
}

export function getInventoryErrorMessage(
  error: unknown,
  fallback = "No se pudo completar la operación. Inténtalo de nuevo.",
): string {
  return getApiErrorMessage(error, fallback);
}
