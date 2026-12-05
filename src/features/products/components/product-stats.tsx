import { CircleDollarSign, Package, TriangleAlert } from "lucide-react";

import { StatCard } from "@/shared/ui/atoms/stat-card";
import type { ProductWithCategoryRow } from "@/features/products/types/product.type";
import { LOW_STOCK_THRESHOLD } from "@/features/products/utils/product";
import { getProductStats } from "@/features/products/utils/product-stats";
import { formatCurrency } from "@/shared/utils/format";

/** Catalog metrics shown above the products table. */
function ProductStats({ rows }: { rows: ProductWithCategoryRow[] }) {
  const { productCount, categoryCount, inventoryValue, lowStockCount } =
    getProductStats(rows);

  return (
    <section className="grid gap-4 sm:grid-cols-3">
      <StatCard
        label="Productos registrados"
        value={productCount}
        hint={`${categoryCount} ${
          categoryCount === 1 ? "categoría en uso" : "categorías en uso"
        }`}
        icon={Package}
      />
      <StatCard
        label="Valor del inventario"
        value={formatCurrency(inventoryValue)}
        hint="Precio × existencias de los productos activos"
        icon={CircleDollarSign}
      />
      <StatCard
        label="Stock bajo"
        value={lowStockCount}
        hint={`Productos activos con ${LOW_STOCK_THRESHOLD} unidades o menos`}
        icon={TriangleAlert}
      />
    </section>
  );
}

export { ProductStats };
