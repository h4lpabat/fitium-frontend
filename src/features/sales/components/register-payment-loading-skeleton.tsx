import { Skeleton } from "@/shared/ui/atoms/skeleton";

type RegisterPaymentLoadingSkeletonProps = {
  /** Accessible name of the loading region. */
  label: string;
};

const CARD_CLASS_NAME =
  "rounded-2xl bg-card p-6 shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]";

/**
 * Placeholder with the shape of the payment screen (balance box and the
 * amount/method form), so nothing jumps when the sale and register arrive.
 */
function RegisterPaymentLoadingSkeleton({ label }: RegisterPaymentLoadingSkeletonProps) {
  return (
    <section
      role="status"
      aria-label={label}
      aria-busy="true"
      className="mx-auto w-full max-w-3xl space-y-6"
    >
      <span className="sr-only">Estamos consultando la venta, su saldo y la caja.</span>

      <div aria-hidden="true" className={`space-y-4 ${CARD_CLASS_NAME}`}>
        <Skeleton className="h-6 w-40" />
        <div className="grid gap-4 sm:grid-cols-2">
          {["customer", "total", "paid", "pending"].map((placeholderKey) => (
            <div key={placeholderKey} className="space-y-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-6 w-32" />
            </div>
          ))}
        </div>
      </div>

      <div aria-hidden="true" className={`space-y-4 ${CARD_CLASS_NAME}`}>
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-11 w-full rounded-xl" />
        <div className="grid gap-2 sm:grid-cols-3">
          <Skeleton className="h-11 rounded-xl" />
          <Skeleton className="h-11 rounded-xl" />
          <Skeleton className="h-11 rounded-xl" />
        </div>
        <div className="flex justify-end gap-2">
          <Skeleton className="h-10 w-36 rounded-xl" />
          <Skeleton className="h-10 w-36 rounded-xl" />
        </div>
      </div>
    </section>
  );
}

export { RegisterPaymentLoadingSkeleton };
