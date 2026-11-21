import type { FilterFn, RowData, TableFeatures } from "@tanstack/react-table";

/** Minúsculas (es), sin tildes ni diacríticos y con espacios colapsados. */
export function normalizeSearchText(value: unknown): string {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase("es")
    .replace(/\s+/g, " ")
    .trim();
}

const isWordChar = (char: string | undefined) =>
  char !== undefined && /[\p{L}\p{N}]/u.test(char);

function hasWordStartingWith(haystack: string, token: string): boolean {
  let index = haystack.indexOf(token);

  while (index !== -1) {
    if (index === 0 || !isWordChar(haystack[index - 1])) {
      return true;
    }
    index = haystack.indexOf(token, index + 1);
  }

  return false;
}

/**
 * Indica si `text` coincide con la búsqueda.
 *
 * - Ignora mayúsculas y tildes.
 * - Cada palabra de la búsqueda debe aparecer al INICIO de alguna palabra del
 *   texto (prefijo), así "activo" no encuentra "inactivo" pero "inac" sí.
 * - Búsqueda vacía coincide siempre.
 */
export function matchesSearch(text: string, query: unknown): boolean {
  const tokens = normalizeSearchText(query).split(" ").filter(Boolean);

  if (tokens.length === 0) {
    return true;
  }

  const haystack = normalizeSearchText(text);

  return tokens.every((token) => hasWordStartingWith(haystack, token));
}

/** Crea un `globalFilterFn` de TanStack Table a partir de un extractor de texto. */
export function createGlobalFilterFn<
  TData extends RowData,
  TFeatures extends TableFeatures = TableFeatures,
>(getSearchText: (row: TData) => string): FilterFn<TFeatures, TData> {
  return (row, _columnId, filterValue) =>
    matchesSearch(getSearchText(row.original), filterValue);
}
