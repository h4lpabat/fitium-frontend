import { cn } from "@/shared/utils/utils";

import type { DashboardGranularity, DashboardPeriod } from "../types/dashboard";
import { pickLabelIndices } from "../utils/dashboard-format";
import { formatBucketAxisLabel } from "../utils/dashboard-period";

const PARTIAL_BUCKET_NOTE: Record<Exclude<DashboardGranularity, "day">, string> = {
  week: "La primera y la última semana pueden estar incompletas: solo cuentan los días del periodo.",
  month: "El primer y el último mes pueden estar incompletos: solo cuentan los días del periodo.",
};

type BucketAxisLabelsProps = {
  bucketDates: string[];
  period: DashboardPeriod;
};

/** Labels that fit under a chart on phones and on wider screens. */
const PHONE_LABEL_COUNT = 4;
const WIDE_LABEL_COUNT = 6;

/** Spaced x-axis labels; the first bucket shows the period start. */
function BucketAxisLabels({ bucketDates, period }: BucketAxisLabelsProps) {
  const renderAxis = (labelCount: number, visibilityClass: string) => (
    <div
      aria-hidden="true"
      className={cn(
        "mt-2 flex justify-between gap-2 text-xs leading-none text-muted-foreground sm:whitespace-nowrap",
        visibilityClass,
      )}
    >
      {pickLabelIndices(bucketDates.length, labelCount).map((index) => (
        <span key={bucketDates[index]}>{formatBucketAxisLabel(bucketDates[index]!, period)}</span>
      ))}
    </div>
  );

  return (
    <>
      {renderAxis(PHONE_LABEL_COUNT, "sm:hidden")}
      {renderAxis(WIDE_LABEL_COUNT, "max-sm:hidden")}
    </>
  );
}

/** Note shown under week/month series, whose edge buckets may be partial. */
function PartialBucketNote({ granularity }: { granularity: DashboardGranularity }) {
  if (granularity === "day") return null;

  return <p className="text-xs text-muted-foreground">{PARTIAL_BUCKET_NOTE[granularity]}</p>;
}

export { BucketAxisLabels, PartialBucketNote };
