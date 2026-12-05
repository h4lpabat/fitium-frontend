import {
  useTable,
  type ColumnDef,
  type PaginationState,
  type ReactTable,
  type RowData,
  type SortingState,
} from "@tanstack/react-table";
import { useCallback, useMemo, useState } from "react";

import type { EmptyTableMeta, ListFeatures } from "@/shared/utils/table/list-features";
import { createGlobalFilterFn } from "@/shared/utils/table/search-filter";

export const DEFAULT_LIST_PAGE_SIZE = 10;

export type UseListTableOptions<
  TData extends RowData,
  TTableMeta extends object = EmptyTableMeta,
> = {
  /** Features creadas con `createListFeatures<TTableMeta>()` (a nivel de módulo). */
  features: ListFeatures<TTableMeta>;
  columns: Array<ColumnDef<ListFeatures<TTableMeta>, TData>>;
  data: TData[];
  getRowId?: (row: TData, index: number) => string;
  meta?: TTableMeta;
  /**
   * Texto en el que se busca para cada fila (búsqueda por inicio de palabra,
   * sin tildes, ver `shared/utils/table/search-filter`). Sin él la lista no tiene
   * búsqueda (p. ej. movimientos de inventario). Debe ser estable (función
   * de módulo): el filtro se memoiza por su identidad y TanStack solo vuelve a
   * filtrar cuando cambian la búsqueda o los datos, no al cambiar la función.
   */
  getSearchText?: (row: TData) => string;
  /** Filas por página. Por defecto 10 (Productos usa 5). */
  pageSize?: number;
  /** Orden inicial (p. ej. `[{ id: "createdAt", desc: true }]`). */
  initialSorting?: SortingState;
  /**
   * Firma de los filtros que la página aplica FUERA de TanStack (categoría,
   * estado, rango de fechas…). Al cambiar, la lista vuelve a la página 1 y el
   * cambio se anuncia en `ListDataTable`.
   */
  filterKey?: string;
};

export type ListTableController<
  TData extends RowData,
  TTableMeta extends object = EmptyTableMeta,
> = {
  table: ReactTable<ListFeatures<TTableMeta>, TData>;
  /** Texto de búsqueda tal como se escribió. */
  search: string;
  /** Cambia la búsqueda y vuelve a la página 1. */
  setSearch: (value: string) => void;
  /** `true` si la búsqueda tiene algo más que espacios. */
  hasSearch: boolean;
  /** Vuelve a la página 1 (para handlers de filtros externos). */
  resetPage: () => void;
  /** Eco de `filterKey`, lo usa `ListDataTable` para el anuncio. */
  filterKey?: string;
};

function firstPage(state: PaginationState): PaginationState {
  return state.pageIndex === 0 ? state : { ...state, pageIndex: 0 };
}

/**
 * `useTable` con la configuración común de las tablas de listado:
 * búsqueda controlada, paginación controlada (10 o `pageSize` filas), vuelta a
 * la página 1 al buscar o al cambiar `filterKey`, orden asc ↔ desc sin quitar
 * (`enableSortingRemoval: false`, `sortDescFirst: false`) y página acotada si
 * los datos se reducen.
 */
export function useListTable<
  TData extends RowData,
  TTableMeta extends object = EmptyTableMeta,
>({
  features,
  columns,
  data,
  getRowId,
  meta,
  getSearchText,
  pageSize = DEFAULT_LIST_PAGE_SIZE,
  initialSorting,
  filterKey,
}: UseListTableOptions<TData, TTableMeta>): ListTableController<
  TData,
  TTableMeta
> {
  const [search, setSearchState] = useState("");
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize,
  });
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);

  // Ajustes de estado durante el render (sin efectos ni renders intermedios).
  if (pagination.pageSize !== pageSize) {
    setPagination({ pageIndex: 0, pageSize });
  }
  if (prevFilterKey !== filterKey) {
    setPrevFilterKey(filterKey);
    setPagination(firstPage);
  }

  // Memoizado por identidad: pasar una función estable (de módulo) para no
  // recalcular el filtrado en cada render.
  const globalFilterFn = useMemo(
    () =>
      getSearchText
        ? createGlobalFilterFn<TData, ListFeatures<TTableMeta>>(getSearchText)
        : undefined,
    [getSearchText],
  );

  const table = useTable({
    features,
    columns,
    data,
    getRowId,
    meta,
    globalFilterFn,
    state: { globalFilter: search, pagination },
    onGlobalFilterChange: setSearchState,
    onPaginationChange: setPagination,
    autoResetPageIndex: false,
    enableSortingRemoval: false,
    sortDescFirst: false,
    initialState: initialSorting ? { sorting: initialSorting } : undefined,
  });

  // Si los datos se reducen (recarga, filtro externo), no quedarse en una
  // página que ya no existe: se mostraría vacía aunque haya filas.
  const filteredCount = table.getFilteredRowModel().rows.length;
  const lastPageIndex = Math.max(0, Math.ceil(filteredCount / pageSize) - 1);
  if (pagination.pageIndex > lastPageIndex) {
    setPagination({ ...pagination, pageIndex: lastPageIndex });
  }

  const setSearch = useCallback((value: string) => {
    setSearchState(value);
    setPagination(firstPage);
  }, []);

  const resetPage = useCallback(() => setPagination(firstPage), []);

  return {
    table,
    search,
    setSearch,
    hasSearch: search.trim().length > 0,
    resetPage,
    filterKey,
  };
}
