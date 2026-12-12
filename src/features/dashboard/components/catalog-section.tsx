import { Package, Tags } from "lucide-react";

import type { DashboardQueries } from "../hooks/use-dashboard-queries";
import { DashboardWidget } from "./dashboard-widget";
import { RankingSkeleton } from "./dashboard-skeletons";
import { SalesByCategoryChart, TopProductsChart } from "./product-rankings";

type CatalogSectionProps = Pick<DashboardQueries, "topProductsQuery" | "salesByCategoryQuery">;

/** What sells: best products and categories of the period. */
function CatalogSection({ topProductsQuery, salesByCategoryQuery }: CatalogSectionProps) {
  return (
    <section aria-label="Productos y categorías" className="grid gap-4 lg:grid-cols-2">
      <DashboardWidget
        title="Productos más vendidos"
        description="Por unidades vendidas en el periodo."
        icon={Package}
        query={topProductsQuery}
        errorFallback="No se pudo cargar el ranking de productos."
        isEmpty={(topProducts) => topProducts.items.length === 0}
        empty={{
          title: "Sin productos vendidos",
          description: "Las ventas de productos del periodo aparecerán en este ranking.",
          actionLabel: "Registrar venta",
          actionTo: "/ventas/nueva",
        }}
        skeleton={<RankingSkeleton />}
      >
        {(topProducts) => <TopProductsChart topProducts={topProducts} />}
      </DashboardWidget>

      <DashboardWidget
        title="Ventas por categoría"
        description="Qué categorías dejan más dinero."
        icon={Tags}
        query={salesByCategoryQuery}
        errorFallback="No se pudo cargar el resumen por categorías."
        isEmpty={(salesByCategory) => salesByCategory.items.length === 0}
        empty={{
          title: "Sin ventas por categoría",
          description: "Cuando vendas productos con categoría, verás su reparto aquí.",
          actionLabel: "Ver categorías",
          actionTo: "/categorias",
        }}
        skeleton={<RankingSkeleton />}
      >
        {(salesByCategory) => <SalesByCategoryChart salesByCategory={salesByCategory} />}
      </DashboardWidget>
    </section>
  );
}

export { CatalogSection };
