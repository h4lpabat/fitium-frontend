/**
 * Texto del rango visible «Mostrando X–Y de N» del pie de tabla (el marcado
 * con `data-slot="table-range"`), distinto de la región `sr-only` de estado.
 * Devuelve `null` si no hay pie de paginación.
 */
export function getVisibleRange(container: HTMLElement): string | null {
  const range = container.querySelector('[data-slot="table-range"]');
  return range?.textContent?.replace(/\s+/g, " ").trim() ?? null;
}
