import { Skeleton } from "@/shared/ui/atoms/skeleton";

const STAT_PLACEHOLDER_KEYS = ["initial", "expected", "collected", "pending"];
const ROW_PLACEHOLDER_KEYS = ["first", "second", "third", "fourth"];

/** Placeholder with the size of the shift totals and movements (no CLS). */
function CashRegisterShiftSkeleton() {
  return (
    <section
      role="status"
      aria-label="Cargando los movimientos del turno"
      aria-busy="true"
      className="space-y-6"
    >
      <span className="sr-only">
        Estamos calculando los saldos y movimientos del turno.
      </span>
      <div aria-hidden="true" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {STAT_PLACEHOLDER_KEYS.map((placeholderKey) => (
          <div
            key={placeholderKey}
            className="space-y-3 rounded-2xl bg-card p-5 shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]"
          >
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-3 w-40" />
          </div>
        ))}
      </div>
      <div
        aria-hidden="true"
        className="space-y-4 rounded-2xl bg-card p-5 shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]"
      >
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-4 w-72 max-w-full" />
        {ROW_PLACEHOLDER_KEYS.map((placeholderKey) => (
          <Skeleton key={placeholderKey} className="h-11 w-full" />
        ))}
      </div>
    </section>
  );
}

export { CashRegisterShiftSkeleton };
