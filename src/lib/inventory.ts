import type { InventoryMovementType } from "@/types/inventory.type";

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

export function parseInventoryMovementDate(
  value?: string | null,
): Date | null {
  if (!value) {
    return null;
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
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
