export type PageItem = number | "ellipsis";

/**
 * Elementos del paginador (números de página y puntos suspensivos).
 *
 * Unifica las copias de `getPageItems`. Había dos variantes:
 *
 * 1. Páginas (`category`, `membership-plan`, `products`, `inventory-movements`,
 *    `cash-register-history`, 5 copias idénticas): hasta 5 páginas se muestran
 *    todas; con más, la lista tiene tamaño estable (4 números en los extremos,
 *    3 en el centro) para que el paginador no "salte" al navegar.
 * 2. `components/ui/data-table.tsx`: umbral 7 y ventana current±1 sin tamaño
 *    estable (p. ej. página 1 de 10 => 1, 2, …, 10).
 *
 * Se adopta la variante 1, que es la que usan hoy las páginas en alcance.
 * `DataTable` quedará con el comportamiento de la variante 1 al migrar
 * (cambio visual menor, aceptado: umbral 5 en vez de 7).
 */
export function getPageItems(
  currentPage: number,
  totalPages: number,
): PageItem[] {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  if (currentPage <= 3) {
    return [1, 2, 3, 4, "ellipsis", totalPages];
  }

  if (currentPage >= totalPages - 2) {
    return [
      1,
      "ellipsis",
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }

  return [
    1,
    "ellipsis",
    currentPage - 1,
    currentPage,
    currentPage + 1,
    "ellipsis",
    totalPages,
  ];
}

export { getPageItems as getPaginationRange };
