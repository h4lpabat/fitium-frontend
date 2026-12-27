import { Skeleton } from "@/shared/ui/atoms/skeleton";
import { TableLoadingSkeleton } from "@/shared/ui/molecules/table-loading-skeleton";

/** Columns of the sales table: #, Hora, Cliente, Tipo, Total, Estado. */
const SALE_LIST_COLUMN_COUNT = 6;
const TOTALS_CARD_COUNT = 3;

/**
 * First load of the sales list: placeholders with the shape of the table and
 * the totals (the filters are always rendered), so nothing jumps when the
 * sales arrive.
 */
function SaleListLoadingSkeleton() {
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

      <TableLoadingSkeleton columnCount={SALE_LIST_COLUMN_COUNT} />

      <div aria-hidden="true" className="grid gap-4 sm:grid-cols-3">
        {totalsCardIndexes.map((cardIndex) => (
          <Skeleton key={cardIndex} className="h-24 rounded-2xl" />
        ))}
      </div>
    </section>
  );
}

export { SaleListLoadingSkeleton };
