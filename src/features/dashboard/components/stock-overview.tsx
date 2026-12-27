import { CheckCircle2 } from "lucide-react";

import { Badge } from "@/shared/ui/atoms/badge";
import { MoneyAmount } from "@/shared/ui/atoms/money-amount";
import { formatDisplayName } from "@/shared/utils/display-text";

import type { StockOverview } from "../types/dashboard";
import { countHiddenRestockProducts, formatInteger } from "../utils/dashboard-format";
import { StatBlock } from "./stat-block";

function pluralizeUnits(count: number): string {
  return count === 1 ? "unidad" : "unidades";
}

/** Current inventory: counts, value and the products to restock. */
function StockOverviewContent({ stock }: { stock: StockOverview }) {
  const hiddenRestockCount = countHiddenRestockProducts(stock);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <dl className="grid grid-cols-1 gap-3 self-start sm:grid-cols-2">
        <StatBlock
          label="Productos activos"
          value={`${formatInteger(stock.activeProducts)} de ${formatInteger(stock.totalProducts)}`}
        />
        <StatBlock
          label="Agotados"
          value={formatInteger(stock.outOfStockCount)}
          toneClass={stock.outOfStockCount > 0 ? "text-destructive" : "text-muted-foreground"}
        />
        <StatBlock
          label={`Stock bajo (1 a ${formatInteger(stock.threshold)} ${pluralizeUnits(stock.threshold)})`}
          value={formatInteger(stock.lowStockCount)}
          toneClass={stock.lowStockCount > 0 ? "text-warning" : "text-muted-foreground"}
        />
        <StatBlock
          label="Valor del inventario"
          value={<MoneyAmount amount={stock.inventoryValue} />}
          hint="A precio de venta"
        />
      </dl>

      <div className="space-y-2">
        <h3 className="text-sm font-medium">Reponer pronto</h3>

        {stock.lowStock.length === 0 ? (
          <p className="flex items-start gap-2 rounded-xl bg-success/10 p-3 text-sm text-success">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            Todo el inventario está por encima del umbral de stock bajo.
          </p>
        ) : (
          <>
            <ul className="space-y-2" aria-label="Productos por reponer">
              {stock.lowStock.map((product) => (
                <li key={product.id} className="flex items-center justify-between gap-x-3 max-sm:flex-wrap">
                  <span className="min-w-0 max-sm:grow max-sm:basis-40">
                    <span className="block text-sm wrap-anywhere sm:truncate">{formatDisplayName(product.name)}</span>
                    <span className="block text-xs wrap-anywhere text-muted-foreground sm:truncate">
                      {formatDisplayName(product.categoryName)}
                    </span>
                  </span>
                  <Badge variant={product.stock === 0 ? "destructive" : "warning"} className="shrink-0 max-sm:ml-auto">
                    {product.stock === 0
                      ? "Agotado"
                      : `${formatInteger(product.stock)} ${pluralizeUnits(product.stock)}`}
                  </Badge>
                </li>
              ))}
            </ul>
            {hiddenRestockCount > 0 ? (
              <p className="text-xs text-muted-foreground">
                {hiddenRestockCount === 1
                  ? "Y 1 producto más por reponer."
                  : `Y ${formatInteger(hiddenRestockCount)} productos más por reponer.`}
              </p>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

export { StockOverviewContent };
