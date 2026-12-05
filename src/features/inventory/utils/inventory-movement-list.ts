import type {
  InventoryMovementFilters,
  InventoryMovementRow,
  InventoryMovementSummary,
} from "@/features/inventory/types/inventory.type";

const UNKNOWN_PRODUCT_NAME = "Producto no disponible";

/** Adds each movement's product name for the table (fallback when unknown). */
export function toInventoryMovementRows(
  movements: InventoryMovementSummary[] | undefined,
  productsById: ReadonlyMap<string, { name: string }>,
): InventoryMovementRow[] {
  return (movements ?? []).map((movement) => ({
    ...movement,
    productName:
      productsById.get(movement.productId)?.name ?? UNKNOWN_PRODUCT_NAME,
  }));
}

/** Units added (positive quantities) and removed (negative ones). */
export function summarizeInventoryMovementTotals(
  rows: InventoryMovementRow[],
): { inbound: number; outbound: number } {
  let inbound = 0;
  let outbound = 0;

  for (const row of rows) {
    if (row.quantity > 0) {
      inbound += row.quantity;
    } else if (row.quantity < 0) {
      outbound += Math.abs(row.quantity);
    }
  }

  return { inbound, outbound };
}

/** Stable text key of the active filters (resets paging and retry scope). */
export function getInventoryMovementFilterSignature(
  filters: InventoryMovementFilters,
): string {
  return [
    filters.productId ?? "",
    filters.type ?? "",
    filters.startDate ?? "",
    filters.endDate ?? "",
  ].join("|");
}
