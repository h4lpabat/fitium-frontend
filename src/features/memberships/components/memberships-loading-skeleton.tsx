import { TableLoadingSkeleton } from "@/shared/ui/molecules/table-loading-skeleton";

type MembershipsLoadingSkeletonProps = {
  /** Columns of the final table, so the placeholder keeps its width. */
  columnCount: number;
};

/**
 * First load of the membership pages: placeholders with the shape of the
 * table (the filters are always rendered), so nothing jumps when data arrives.
 */
function MembershipsLoadingSkeleton({
  columnCount,
}: MembershipsLoadingSkeletonProps) {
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

      <TableLoadingSkeleton columnCount={columnCount} />
    </section>
  );
}

export { MembershipsLoadingSkeleton };
