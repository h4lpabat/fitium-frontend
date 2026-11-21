import { formatCurrency } from "@/lib/format";
import type { ProductWithCategoryRow } from "@/types/product.type";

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

export function getProductSearchValue(product: ProductWithCategoryRow) {
  const price = Number.isFinite(product.price)
    ? formatCurrency(product.price)
    : "";
  const stock = Number.isFinite(product.stock) ? String(product.stock) : "";
  const stockLabel = getProductStockLabel(product.stock);
  const statusLabel = product.isActive ? "activo" : "inactivo";

  return [
    product.name,
    product.category.name,
    price,
    stock,
    `${stock} unidades`,
    stockLabel,
    statusLabel,
  ]
    .join(" ")
    .toLocaleLowerCase("es");
}
