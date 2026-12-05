import { formatCurrency } from "@/shared/utils/format";
import type { ProductWithCategoryRow } from "@/features/products/types/product.type";

export const LOW_STOCK_THRESHOLD = 5;

export function getProductStockLabel(stock: number) {
  if (stock <= 0) {
    return "Agotado";
  }

  if (stock <= LOW_STOCK_THRESHOLD) {
    return "Stock bajo";
  }

  return "Disponible";
}

export function formatUnits(value: number) {
  return `${value} ${value === 1 ? "unidad" : "unidades"}`;
}

/**
 * Texto en el que busca la tabla de productos (por inicio de palabra, sin
 * tildes; ver `lib/table/search-filter`): nombre, categoría, precio, stock,
 * disponibilidad y estado. Así «activo» no encuentra los inactivos y «inac» sí.
 * Extractor puro de la fila (a nivel de módulo).
 */
export function getProductSearchText(product: ProductWithCategoryRow) {
  const price = Number.isFinite(product.price)
    ? formatCurrency(product.price)
    : "";
  const stock = Number.isFinite(product.stock) ? formatUnits(product.stock) : "";

  return [
    product.name,
    product.category.name,
    price,
    stock,
    getProductStockLabel(product.stock),
    product.isActive ? "activo" : "inactivo",
  ].join(" ");
}
