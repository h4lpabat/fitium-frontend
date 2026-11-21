/**
 * Convierte un valor de fecha de la API en `Date`.
 * Devuelve `null` si falta o no es una fecha válida.
 *
 * Unifica `parseCashRegisterDate` (lib/cash-register.ts) y
 * `parseInventoryMovementDate` (lib/inventory.ts), que eran idénticas.
 */
export function parseApiDate(value?: string | null): Date | null {
  if (!value) {
    return null;
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}
