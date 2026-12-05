import { useMemo, useState } from "react";

import { getPageRange } from "@/shared/utils/table/page-range";
import type { PageItem } from "@/shared/utils/table/pagination";
import { getWindowedPageItems } from "@/shared/utils/table/windowed-page-items";

export type DataTableSortDirection = "asc" | "desc";

export type DataTableSort = { id: string; direction: DataTableSortDirection };

/** The column fields the hook needs to sort; `DataTableColumn` satisfies it. */
export type SortableDataTableColumn<TRow> = {
  id: string;
  sortable?: boolean;
  sortValue?: (row: TRow) => string | number;
};

type UseDataTableRowsOptions<TRow> = {
  rows: TRow[];
  columns: SortableDataTableColumn<TRow>[];
  searchable: boolean;
  searchValue?: (row: TRow) => string;
  pageSize: number;
  initialSort?: DataTableSort;
};

export type DataTableRowsController<TRow> = {
  query: string;
  canSearch: boolean;
  sort: DataTableSort | null;
  pageRows: TRow[];
  currentPage: number;
  pageCount: number;
  rangeStart: number;
  rangeEnd: number;
  totalCount: number;
  pageItems: PageItem[];
  handleSearch: (value: string) => void;
  toggleSort: (column: SortableDataTableColumn<TRow>) => void;
  goToPage: (nextPage: number) => void;
};

/**
 * Client-side search, sorting and pagination of `DataTable`. Searching goes
 * back to the first page; texts compare with the Spanish locale.
 */
export function useDataTableRows<TRow>({
  rows,
  columns,
  searchable,
  searchValue,
  pageSize,
  initialSort,
}: UseDataTableRowsOptions<TRow>): DataTableRowsController<TRow> {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<DataTableSort | null>(initialSort ?? null);

  const canSearch = Boolean(searchable && searchValue);

  const filteredRows = useMemo(() => {
    if (!canSearch || !query.trim() || !searchValue) return rows;

    const normalizedQuery = query.trim().toLocaleLowerCase("es");
    return rows.filter((row) =>
      searchValue(row).toLocaleLowerCase("es").includes(normalizedQuery),
    );
  }, [canSearch, rows, query, searchValue]);

  const sortedRows = useMemo(() => {
    if (!sort) return filteredRows;

    const sortColumn = columns.find((column) => column.id === sort.id);
    if (!sortColumn?.sortValue) return filteredRows;

    const readValue = sortColumn.sortValue;
    return [...filteredRows].sort((rowA, rowB) => {
      const valueA = readValue(rowA);
      const valueB = readValue(rowB);

      if (typeof valueA === "number" && typeof valueB === "number") {
        return sort.direction === "asc" ? valueA - valueB : valueB - valueA;
      }

      return sort.direction === "asc"
        ? String(valueA).localeCompare(String(valueB), "es")
        : String(valueB).localeCompare(String(valueA), "es");
    });
  }, [columns, filteredRows, sort]);

  const { pageIndex, currentPage, pageCount, rangeStart, rangeEnd } =
    getPageRange({
      requestedPageIndex: page - 1,
      pageSize,
      totalCount: sortedRows.length,
      pageCount: Math.ceil(sortedRows.length / pageSize),
    });
  const startIndex = pageIndex * pageSize;

  function handleSearch(value: string) {
    setQuery(value);
    setPage(1);
  }

  function toggleSort(column: SortableDataTableColumn<TRow>) {
    if (!column.sortable || !column.sortValue) return;

    setSort((previous) => {
      if (previous?.id !== column.id) {
        return { id: column.id, direction: "asc" };
      }

      return {
        id: column.id,
        direction: previous.direction === "asc" ? "desc" : "asc",
      };
    });
  }

  function goToPage(nextPage: number) {
    setPage(Math.min(Math.max(nextPage, 1), pageCount));
  }

  return {
    query,
    canSearch,
    sort,
    pageRows: sortedRows.slice(startIndex, startIndex + pageSize),
    currentPage,
    pageCount,
    rangeStart,
    rangeEnd,
    totalCount: sortedRows.length,
    pageItems: getWindowedPageItems(currentPage, pageCount),
    handleSearch,
    toggleSort,
    goToPage,
  };
}
