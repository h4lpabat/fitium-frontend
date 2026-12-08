import { Skeleton } from "@/shared/ui/atoms/skeleton";

const SKELETON_ROW_COUNT = 5;

type MembershipsLoadingSkeletonProps = {
  /** Columns of the final table, so the placeholder keeps its width. */
  columnCount: number;
};

/**
 * First load of the membership pages: placeholders with the shape of the
 * filters card and the table, so nothing jumps when the data arrives.
 */
function MembershipsLoadingSkeleton({
  columnCount,
}: MembershipsLoadingSkeletonProps) {
  const columnIndexes = Array.from({ length: columnCount }, (_, i) => i);
  const rowIndexes = Array.from({ length: SKELETON_ROW_COUNT }, (_, i) => i);

  return (
    <section
      role="status"
      aria-label="Cargando membresías"
      aria-busy="true"
      className="space-y-6"
    >
      <span className="sr-only">
        Estamos reuniendo las membresías, los clientes y los planes.
      </span>

      <div
        aria-hidden="true"
        className="space-y-5 rounded-2xl bg-card p-5 shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]"
      >
        <Skeleton className="h-5 w-24" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
        </div>
      </div>

      <div
        aria-hidden="true"
        className="space-y-4 rounded-2xl bg-card p-5 shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]"
      >
        <Skeleton className="h-5 w-48" />
        {rowIndexes.map((rowIndex) => (
          <div
            key={rowIndex}
            className="grid gap-4"
            style={{
              gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))`,
            }}
          >
            {columnIndexes.map((columnIndex) => (
              <Skeleton key={columnIndex} className="h-6" />
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

export { MembershipsLoadingSkeleton };
