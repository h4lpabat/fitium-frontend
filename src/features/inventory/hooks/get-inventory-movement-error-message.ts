import { getInventoryErrorMessage } from "@/features/inventory/api/inventory.api";

/** Message of the error screen when the movements list does not load. */
export function getInventoryMovementErrorMessage(error: unknown): string {
  return getInventoryErrorMessage(
    error,
    "Revisa tu conexión e inténtalo de nuevo.",
  );
}
