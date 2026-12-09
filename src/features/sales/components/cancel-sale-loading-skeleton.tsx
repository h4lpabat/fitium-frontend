import { Skeleton } from "@/shared/ui/atoms/skeleton";

type CancelSaleLoadingSkeletonProps = {
  /** Accessible name of the loading region. */
  label: string;
};

/**
 * Placeholder with the shape of the cancel screen (consequences box and the
 * reason form), so nothing jumps when the sale and its register arrive.
 */
function CancelSaleLoadingSkeleton({ label }: CancelSaleLoadingSkeletonProps) {
  return (
    <section
      role="status"
      aria-label={label}
      aria-busy="true"
      className="space-y-6"
    >
      <span className="sr-only">
        Estamos consultando la venta y su caja.
      </span>

      <div aria-hidden="true" className="space-y-3 rounded-2xl bg-muted/40 p-5">
        <Skeleton className="h-5 w-56" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-4/5" />
      </div>

      <div
        aria-hidden="true"
        className="space-y-4 rounded-2xl bg-card p-6 shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]"
      >
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-20 w-full rounded-xl" />
        <div className="flex justify-end gap-2">
          <Skeleton className="h-10 w-28 rounded-xl" />
          <Skeleton className="h-10 w-32 rounded-xl" />
        </div>
      </div>
    </section>
  );
}

export { CancelSaleLoadingSkeleton };
