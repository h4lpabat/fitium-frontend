import {
  columnFilteringFeature,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  globalFilteringFeature,
  metaHelper,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
} from "@tanstack/react-table";

/** Place of the column in the card that replaces the row on narrow screens. */
export type ListColumnCardSlot = "title" | "highlight" | "detail" | "actions";

/** Meta de columna común a todas las listas (clases y lugar en la tarjeta; `hidden` no oculta en la tarjeta). */
export type ListColumnMeta = {
  /** Clases de la celda (p. ej. `text-right`). */
  className?: string;
  /** Clases del encabezado `th`. */
  headerClassName?: string;
  /** Slot in the card (`detail`, with its label, by default). */
  cardSlot?: ListColumnCardSlot;
  /** Name in the card and in the sort control, when the header is not enough. */
  cardLabel?: string;
};

/** Meta de tabla por defecto cuando la lista no necesita callbacks. */
export type EmptyTableMeta = Record<never, never>;

/**
 * Features de TanStack Table v9 para las tablas de listado: orden, filtro por
 * columna, filtro global y paginación, con meta de tabla tipado por página y
 * meta de columna común (`ListColumnMeta`).
 *
 * Unifica los `*.features.ts` de categorías, planes, productos, movimientos e
 * historial de caja. Llamar UNA vez por tabla a nivel de módulo:
 *
 * ```ts
 * export const categoryFeatures = createListFeatures<CategoryTableMeta>();
 * ```
 *
 * Cada llamada crea sus propios modelos de fila (no comparten cachés).
 */
export function createListFeatures<
  TTableMeta extends object = EmptyTableMeta,
>() {
  return tableFeatures({
    columnFilteringFeature,
    globalFilteringFeature,
    rowPaginationFeature,
    rowSortingFeature,
    filteredRowModel: createFilteredRowModel(),
    paginatedRowModel: createPaginatedRowModel(),
    sortedRowModel: createSortedRowModel(),
    tableMeta: metaHelper<TTableMeta>(),
    columnMeta: metaHelper<ListColumnMeta>(),
  });
}

/** Tipo de las features de una lista con meta de tabla `TTableMeta`. */
export type ListFeatures<TTableMeta extends object = EmptyTableMeta> =
  ReturnType<typeof createListFeatures<TTableMeta>>;
