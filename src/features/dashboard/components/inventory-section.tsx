import { Boxes } from "lucide-react";

import type { DashboardQueries } from "../hooks/use-dashboard-queries";
import { DashboardWidget } from "./dashboard-widget";
import { StatGridSkeleton } from "./dashboard-skeletons";
import { StockOverviewContent } from "./stock-overview";

/** Today's inventory; it does not depend on the selected period. */
function InventorySection({ stockQuery }: Pick<DashboardQueries, "stockQuery">) {
  return (
    <DashboardWidget
      title="Inventario"
      description="Foto actual del stock y de los productos por reponer. No depende del periodo."
      icon={Boxes}
      query={stockQuery}
      errorFallback="No se pudo cargar el estado del inventario."
      isEmpty={(stock) => stock.totalProducts === 0}
      empty={{
        title: "Todavía no hay productos",
        description: "Crea tu primer producto para ver aquí el estado del inventario.",
        actionLabel: "Ver productos",
        actionTo: "/productos",
      }}
      skeleton={<StatGridSkeleton />}
    >
      {(stock) => <StockOverviewContent stock={stock} />}
    </DashboardWidget>
  );
}

export { InventorySection };
