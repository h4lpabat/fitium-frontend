import { Skeleton } from "@/shared/ui/atoms/skeleton";

const SKELETON_ROW_COUNT = 5;
/** Columns of the sales table: #, Hora, Cliente, Tipo, Total, Estado. */
const SALE_LIST_COLUMN_COUNT = 6;
const TOTALS_CARD_COUNT = 3;

/**
 * First load of the sales list: placeholders with the shape of the table and
 * the totals (the filters are always rendered), so nothing jumps when the
 * sales arrive.
 */
function SaleListLoadingSkeleton() {
  const columnIndexes = Array.from(
    { length: SALE_LIST_COLUMN_COUNT },
    (_, i) => i,
  );
  const rowIndexes = Array.from({ length: SKELETON_ROW_COUNT }, (_, i) => i);
  const totalsCardIndexes = Array.from(
    { length: TOTALS_CARD_COUNT },
    (_, i) => i,
  );

  return (
    <section
      role="status"
      aria-label="Cargando ventas"
      aria-busy="true"
      className="space-y-8"
    >
      <span className="sr-only">Estamos consultando las ventas del día.</span>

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
              gridTemplateColumns: `repeat(${SALE_LIST_COLUMN_COUNT}, minmax(0, 1fr))`,
            }}
          >
            {columnIndexes.map((columnIndex) => (
              <Skeleton key={columnIndex} className="h-6" />
            ))}
          </div>
        ))}
      </div>

      <div aria-hidden="true" className="grid gap-4 sm:grid-cols-3">
        {totalsCardIndexes.map((cardIndex) => (
          <Skeleton key={cardIndex} className="h-24 rounded-2xl" />
        ))}
      </div>
    </section>
  );
}

export { SaleListLoadingSkeleton };
