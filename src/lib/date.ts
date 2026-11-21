const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_PREFIX_PATTERN = /^\d{4}-\d{2}-\d{2}(?:T|$)/;

/**
 * Convierte un valor de fecha de la API en `Date`.
 * Devuelve `null` si falta o no es una fecha válida.
 *
 * Solo acepta ISO 8601 (`aaaa-mm-dd` o `aaaa-mm-ddThh:mm...`); texto como "1",
 * "noviembre 2026" o "11/21/2026", que V8 interpretaría de forma arbitraria,
 * es inválido.
 *
 * - Con zona (`...Z`, `...-05:00`): el instante exacto.
 * - Fecha y hora sin zona (`2026-11-21T10:00:00`): hora local (estándar de JS).
 * - Solo fecha (`2026-11-21`): el día calendario LOCAL a las 00:00. JS la
 *   interpretaría como medianoche UTC, y en Colombia se vería como el 20 a las
 *   19:00. Un día inexistente ("2026-02-31") es inválido.
 *
 * Unifica `parseCashRegisterDate` (lib/cash-register.ts) y
 * `parseInventoryMovementDate` (lib/inventory.ts), que eran idénticas.
 */
export function parseApiDate(value?: string | null): Date | null {
  if (!value || !ISO_PREFIX_PATTERN.test(value)) {
    return null;
  }

  const dateOnly = DATE_ONLY_PATTERN.exec(value);
  const date = dateOnly
    ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
    : new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  if (
    dateOnly &&
    (date.getMonth() !== Number(dateOnly[2]) - 1 ||
      date.getDate() !== Number(dateOnly[3]))
  ) {
    return null;
  }

  return date;
}
