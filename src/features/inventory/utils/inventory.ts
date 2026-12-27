import { parseApiDate } from "@/shared/utils/date";
import type { InventoryMovementType } from "@/features/inventory/types/inventory.type";

const UNKNOWN_MOVEMENT_TYPE_LABEL = "Otro movimiento";

const quantityFormatter = new Intl.NumberFormat("es-CO");

export const inventoryMovementTypeLabels: Record<
  InventoryMovementType,
  string
> = {
  IN: "Entrada",
  SALE: "Venta",
  ADJUSTMENT: "Ajuste",
  CANCELLATION: "Cancelación",
};

/**
 * A code the backend adds later must never show up blank or raw. Own keys
 * only: "constructor" must not resolve to an Object.prototype member.
 */
export function getInventoryMovementTypeLabel(
  type: InventoryMovementType,
): string {
  return Object.hasOwn(inventoryMovementTypeLabels, type)
    ? inventoryMovementTypeLabels[type]
    : UNKNOWN_MOVEMENT_TYPE_LABEL;
}

export function parseInventoryMovementDate(
  value?: string | null,
): Date | null {
  return parseApiDate(value);
}

/**
 * Serializa una fecha local como día de calendario (`YYYY-MM-DD`).
 *
 * El backend interpreta este formato como un día completo en la zona horaria
 * de Bogotá, por lo que no se debe usar `toISOString()`, que desplaza el día
 * según el huso horario del equipo.
 */
export function toCalendarDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function formatQuantity(value: number): string {
  return quantityFormatter.format(Math.abs(value));
}
