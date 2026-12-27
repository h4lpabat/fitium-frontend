import { MoneyAmount } from "@/shared/ui/atoms/money-amount";
import { formatDisplayName } from "@/shared/utils/display-text";
import { cn } from "@/shared/utils/utils";

import type { SalesByCategory, TopProducts } from "../types/dashboard";
import { formatInteger, toChartHeight } from "../utils/dashboard-format";

const MAX_VISIBLE_CATEGORIES = 6;

type RankingRow = {
  id: string;
  name: string;
  /** Value that sets the bar length. */
  barValue: number;
  quantity: number;
  revenue: number;
};

function RankingList({ rows, label, barClass }: { rows: RankingRow[]; label: string; barClass: string }) {
  const maxBarValue = Math.max(0, ...rows.map((row) => row.barValue));

  return (
    <ol className="space-y-4" aria-label={label}>
      {rows.map((row, index) => (
        <li key={row.id} className="space-y-1">
          <div className="flex items-baseline justify-between gap-x-3 max-sm:flex-wrap">
            <span className="flex min-w-0 items-baseline gap-2 max-sm:grow max-sm:basis-40">
              <span className="w-4 shrink-0 text-right text-xs text-muted-foreground tabular-nums" aria-hidden="true">
                {index + 1}
              </span>
              <span className="min-w-0 text-sm wrap-anywhere sm:truncate">{row.name}</span>
            </span>
            <span className="shrink-0 text-xs text-muted-foreground tabular-nums max-sm:ml-auto">
              {formatInteger(row.quantity)} un.
            </span>
          </div>
          <div className="ml-6 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            <div
              className={cn("h-full rounded-full", barClass)}
              style={{ width: `${toChartHeight(row.barValue, maxBarValue)}%` }}
            />
          </div>
          <p className="ml-6 text-xs text-muted-foreground">
            <MoneyAmount amount={row.revenue} /> en ventas
          </p>
        </li>
      ))}
    </ol>
  );
}

/** Best-selling products by units. */
function TopProductsChart({ topProducts }: { topProducts: TopProducts }) {
  return (
    <RankingList
      label="Productos más vendidos"
      barClass="bg-chart-1"
      rows={topProducts.items.map((product) => ({
        id: product.productId,
        name: formatDisplayName(product.name),
        barValue: product.quantity,
        quantity: product.quantity,
        revenue: product.revenue,
      }))}
    />
  );
}

/** Product sales grouped by category, by revenue. */
function SalesByCategoryChart({ salesByCategory }: { salesByCategory: SalesByCategory }) {
  const visibleCategories = salesByCategory.items.slice(0, MAX_VISIBLE_CATEGORIES);
  const hiddenCategoryCount = salesByCategory.items.length - visibleCategories.length;

  return (
    <div className="space-y-3">
      <RankingList
        label="Ventas por categoría"
        barClass="bg-chart-3/80"
        rows={visibleCategories.map((category) => ({
          id: category.categoryId,
          name: formatDisplayName(category.name),
          barValue: category.revenue,
          quantity: category.quantity,
          revenue: category.revenue,
        }))}
      />
      {hiddenCategoryCount > 0 ? (
        <p className="text-xs text-muted-foreground">
          {hiddenCategoryCount === 1
            ? "Y 1 categoría más con ventas en el periodo."
            : `Y ${hiddenCategoryCount} categorías más con ventas en el periodo.`}
        </p>
      ) : null}
    </div>
  );
}

export { SalesByCategoryChart, TopProductsChart };
