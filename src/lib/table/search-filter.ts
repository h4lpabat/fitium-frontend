import type { FilterFn, RowData, TableFeatures } from "@tanstack/react-table";

/**
 * Minúsculas (es), sin tildes ni diacríticos y con espacios colapsados.
 *
 * Para que los importes se encuentren sin importar cómo se escriban
 * ("12000", "12.000", "$12.000" y "$\u00a012.000"), se quitan los separadores
 * entre dígitos y el signo "$". Así "000" tampoco encuentra todos los miles.
 */
export function normalizeSearchText(value: unknown): string {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase("es")
    .replace(/(\d)[.,](?=\d)/g, "$1")
    .replace(/\$/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Fecha corta `dd/mm/aaaa` (hora local) para añadir al texto de búsqueda junto
 * al formato largo de `formatDate`, de modo que "21/11" encuentre
 * "21 de noviembre de 2026". Fecha inválida: cadena vacía.
 */
export function toSearchDateText(date: Date): string {
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");

  return `${day}/${month}/${date.getFullYear()}`;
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
