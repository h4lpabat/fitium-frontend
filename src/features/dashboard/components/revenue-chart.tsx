import { MoneyAmount } from "@/shared/ui/atoms/money-amount";
import { formatCurrency } from "@/shared/utils/format";

import type { RevenueSeries } from "../types/dashboard";
import { formatCompactCurrency, formatInteger, niceMax, toChartHeight } from "../utils/dashboard-format";
import { formatBucketAxisLabel, GRANULARITY_NOUN } from "../utils/dashboard-period";
import { BucketAxisLabels, PartialBucketNote } from "./bucket-axis-labels";
import { BucketDataTable } from "./bucket-data-table";

const GRID_TICKS = [1, 0.75, 0.5, 0.25, 0] as const;

/** Revenue series: grouped bars of money received and invoiced. */
function RevenueChart({ series }: { series: RevenueSeries }) {
  const { points, totals, granularity, period } = series;
  const chartMax = niceMax(
    Math.max(0, ...points.map((point) => Math.max(point.payments, point.salesTotal))),
  );
  const granularityNoun = GRANULARITY_NOUN[granularity];

  return (
    <figure className="space-y-4">
      <div
        role="img"
        aria-label={`Ingresos por ${granularityNoun}. Cobrado: ${formatCurrency(totals.payments)}. Facturado: ${formatCurrency(totals.salesTotal)}.`}
        className="flex gap-3"
      >
        <div className="flex h-56 w-14 shrink-0 flex-col justify-between text-right text-xs leading-none text-muted-foreground tabular-nums">
          {GRID_TICKS.map((tick) => (
            <span key={tick}>{formatCompactCurrency(chartMax * tick)}</span>
          ))}
        </div>

        <div className="min-w-0 flex-1">
          <div className="relative h-56">
            <div aria-hidden="true" className="absolute inset-0 flex flex-col justify-between">
              {GRID_TICKS.map((tick) => (
                <span key={tick} className="block border-t border-border/60" />
              ))}
            </div>

            <div className="absolute inset-0 flex items-end gap-px">
              {points.map((point) => (
                <div
                  key={point.date}
                  className="flex h-full flex-1 items-end gap-px"
                  title={`${formatBucketAxisLabel(point.date, period)}: cobrado ${formatCurrency(point.payments)} · facturado ${formatCurrency(point.salesTotal)}`}
                >
                  <span
                    className="flex-1 rounded-t-sm bg-chart-1"
                    style={{ height: `${toChartHeight(point.payments, chartMax)}%` }}
                  />
                  <span
                    className="flex-1 rounded-t-sm bg-chart-3/80"
                    style={{ height: `${toChartHeight(point.salesTotal, chartMax)}%` }}
                  />
                </div>
              ))}
            </div>
          </div>

          <BucketAxisLabels bucketDates={points.map((point) => point.date)} period={period} />
        </div>
      </div>

      <figcaption className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-chart-1" aria-hidden="true" />
          Cobrado
          <MoneyAmount amount={totals.payments} className="font-medium text-foreground" />
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-chart-3/80" aria-hidden="true" />
          Facturado
          <MoneyAmount amount={totals.salesTotal} className="font-medium text-foreground" />
        </span>
        <span>
          {formatInteger(totals.salesCount)} {totals.salesCount === 1 ? "venta" : "ventas"}
        </span>
      </figcaption>

      <PartialBucketNote granularity={granularity} />

      <BucketDataTable
        caption={`Ingresos por ${granularityNoun}`}
        granularity={granularity}
        period={period}
        valueHeaders={["Cobrado", "Facturado"]}
        rows={points.map((point) => ({
          bucketDate: point.date,
          values: [formatCurrency(point.payments), formatCurrency(point.salesTotal)],
        }))}
      />
    </figure>
  );
}

export { RevenueChart };
