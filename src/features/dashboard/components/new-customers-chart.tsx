import type { NewCustomersSeries } from "../types/dashboard";
import { formatInteger, niceMax, toChartHeight } from "../utils/dashboard-format";
import { formatBucketAxisLabel, GRANULARITY_NOUN } from "../utils/dashboard-period";
import { BucketAxisLabels, PartialBucketNote } from "./bucket-axis-labels";
import { BucketDataTable } from "./bucket-data-table";

/** New customers per bucket: simple bars with spaced labels. */
function NewCustomersChart({ series }: { series: NewCustomersSeries }) {
  const { points, granularity, period, total } = series;
  const chartMax = niceMax(Math.max(0, ...points.map((point) => point.count)));
  const granularityNoun = GRANULARITY_NOUN[granularity];

  return (
    <div className="space-y-4">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm text-muted-foreground">Total del periodo</p>
        <p className="text-lg font-semibold tracking-tight tabular-nums">{formatInteger(total)}</p>
      </div>

      <div
        role="img"
        aria-label={`Clientes nuevos por ${granularityNoun}: ${formatInteger(total)} en total.`}
      >
        <div className="relative h-36">
          <div aria-hidden="true" className="absolute inset-0 flex flex-col justify-between">
            <span className="block border-t border-border/60" />
            <span className="block border-t border-dashed border-border/60" />
            <span className="block border-t border-border/60" />
          </div>

          <div className="absolute inset-0 flex items-end gap-px">
            {points.map((point) => (
              <div
                key={point.date}
                className="flex h-full flex-1 items-end"
                title={`${formatBucketAxisLabel(point.date, period)}: ${formatInteger(point.count)} ${point.count === 1 ? "cliente" : "clientes"}`}
              >
                <span
                  className="w-full rounded-t-sm bg-chart-1"
                  style={{ height: `${toChartHeight(point.count, chartMax)}%` }}
                />
              </div>
            ))}
          </div>
        </div>

        <BucketAxisLabels bucketDates={points.map((point) => point.date)} period={period} />
      </div>

      <PartialBucketNote granularity={granularity} />

      <BucketDataTable
        caption={`Clientes nuevos por ${granularityNoun}`}
        granularity={granularity}
        period={period}
        valueHeaders={["Clientes"]}
        rows={points.map((point) => ({ bucketDate: point.date, values: [formatInteger(point.count)] }))}
      />
    </div>
  );
}

export { NewCustomersChart };
