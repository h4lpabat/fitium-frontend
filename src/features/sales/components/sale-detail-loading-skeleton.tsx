import { Skeleton } from "@/shared/ui/atoms/skeleton";

const SUMMARY_FIELD_COUNT = 6;
const LINE_ROW_COUNT = 3;
const TOTALS_CARD_COUNT = 3;

function buildIndexes(count: number): number[] {
  return Array.from({ length: count }, (_, i) => i);
}

/**
 * First load of the sale detail: placeholders with the shape of the summary,
 * the lines and the totals, so nothing jumps when the sale arrives.
 */
function SaleDetailLoadingSkeleton() {
  return (
    <section
      role="status"
      aria-label="Cargando la venta"
      aria-busy="true"
      className="space-y-6"
    >
      <span className="sr-only">
        Estamos consultando los datos, las líneas y los pagos de la venta.
      </span>

      <div
        aria-hidden="true"
        className="grid gap-x-6 gap-y-5 rounded-2xl bg-card p-6 shadow-sm ring-1 ring-black/[0.03] sm:grid-cols-2 lg:grid-cols-3 dark:ring-white/[0.04]"
      >
        {buildIndexes(SUMMARY_FIELD_COUNT).map((fieldIndex) => (
          <div key={fieldIndex} className="space-y-2">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-5 w-32" />
          </div>
        ))}
      </div>

      <div aria-hidden="true" className="space-y-3">
        <Skeleton className="h-6 w-48" />
        {buildIndexes(LINE_ROW_COUNT).map((rowIndex) => (
          <Skeleton key={rowIndex} className="h-10" />
        ))}
      </div>

      <div aria-hidden="true" className="grid gap-4 sm:grid-cols-3">
        {buildIndexes(TOTALS_CARD_COUNT).map((cardIndex) => (
          <Skeleton key={cardIndex} className="h-20 rounded-2xl" />
        ))}
      </div>
    </section>
  );
}

export { SaleDetailLoadingSkeleton };
