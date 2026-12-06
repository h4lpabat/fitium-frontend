/** Convierte una fecha ISO en `Date`; `null` si falta o es inválida. */
export function parseCustomerHistoryDate(
  value: string | null | undefined,
): Date | null {
  if (!value) {
    return null;
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}
