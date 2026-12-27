import { Skeleton } from "@/shared/ui/atoms/skeleton";

/** Six KPI cards with the size of `StatCard`. */
function DashboardKpisSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }, (_, index) => (
        <Skeleton key={index} className="h-36 rounded-2xl" />
      ))}
    </div>
  );
}

/** Bar chart: plot area (h-56 or h-36) plus legend line. */
function BarChartSkeleton({ heightClass = "h-56" }: { heightClass?: "h-56" | "h-36" }) {
  return (
    <div className="space-y-4">
      <Skeleton className={`${heightClass} w-full`} />
      <div className="flex gap-3">
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-4 w-1/4" />
      </div>
    </div>
  );
}

/** Donut (size-40) plus three legend rows. */
function DonutChartSkeleton() {
  return (
    <div className="flex flex-col items-center gap-5">
      <Skeleton className="size-40 rounded-full" />
      <div className="w-full space-y-2">
        {Array.from({ length: 3 }, (_, index) => (
          <Skeleton key={index} className="h-5 w-full" />
        ))}
      </div>
    </div>
  );
}

/** Ranking rows (name, bar, amount). */
function RankingSkeleton({ rowCount = 5 }: { rowCount?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: rowCount }, (_, index) => (
        <div key={index} className="space-y-1">
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-1.5 w-full" />
          <Skeleton className="h-4 w-1/3" />
        </div>
      ))}
    </div>
  );
}

/** Grid of four figures plus a short list. */
function StatGridSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-16 sm:h-20" />
        ))}
      </div>
      <div className="space-y-2">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-9" />
        ))}
      </div>
    </div>
  );
}

export {
  BarChartSkeleton,
  DashboardKpisSkeleton,
  DonutChartSkeleton,
  RankingSkeleton,
  StatGridSkeleton,
};
