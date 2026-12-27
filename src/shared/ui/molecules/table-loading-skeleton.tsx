import type { CSSProperties } from "react";

import { Skeleton } from "@/shared/ui/atoms/skeleton";

const SKELETON_ROW_COUNT = 5;

type TableLoadingSkeletonProps = {
  /** Columns of the final table, so the placeholder keeps its shape. */
  columnCount: number;
};

/** Placeholder of a list: rows on wide screens, cards on narrow ones. */
function TableLoadingSkeleton({ columnCount }: TableLoadingSkeletonProps) {
  const columnIndexes = Array.from({ length: columnCount }, (_, i) => i);
  const rowIndexes = Array.from({ length: SKELETON_ROW_COUNT }, (_, i) => i);

  return (
    <div
      aria-hidden="true"
      className="rounded-2xl bg-card p-4 shadow-sm ring-1 ring-black/[0.03] lg:p-5 dark:ring-white/[0.04]"
    >
      <Skeleton className="h-5 w-48" />
      <Skeleton className="mt-4 h-11 lg:hidden" />
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-1 lg:gap-4">
        {rowIndexes.map((rowIndex) => (
          <div
            key={rowIndex}
            className="grid grid-cols-2 gap-3 rounded-xl p-4 ring-1 ring-border lg:grid-cols-(--row-columns) lg:gap-4 lg:p-0 lg:ring-0"
            style={{
              "--row-columns": `repeat(${columnCount}, minmax(0, 1fr))`,
            } as CSSProperties}
          >
            {columnIndexes.map((columnIndex) => (
              <Skeleton key={columnIndex} className="h-5 nth-[n+3]:col-span-2 lg:h-6 lg:nth-[n+3]:col-span-1" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export { TableLoadingSkeleton, type TableLoadingSkeletonProps };
