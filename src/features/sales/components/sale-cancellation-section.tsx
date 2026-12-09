import { Ban } from "lucide-react";

import { useAuthStore } from "@/features/auth";
import { DateTimeStack, DetailItem } from "@/shared/ui";
import { parseApiDate } from "@/shared/utils/date";

import type { SaleDetailOutput } from "../api/sale-response";
import { getSaleAttendeeName } from "../utils/sale-detail";

type SaleCancellationSectionProps = {
  sale: Pick<
    SaleDetailOutput,
    "status" | "cancelledAt" | "cancelledById" | "cancellationReason"
  >;
};

function NotAvailable() {
  return <span className="text-muted-foreground">No disponible</span>;
}

/** When, by whom and why a cancelled sale was cancelled (audit trail). */
function SaleCancellationSection({ sale }: SaleCancellationSectionProps) {
  const currentUser = useAuthStore((state) => state.user);

  if (sale.status !== "CANCELLED") {
    return null;
  }

  const cancelledAtDate = parseApiDate(sale.cancelledAt);

  return (
    <section
      aria-labelledby="sale-cancellation-heading"
      className="space-y-4 rounded-2xl bg-destructive/10 p-5 shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]"
    >
      <div className="flex items-center gap-2 text-destructive">
        <Ban className="size-4" aria-hidden="true" />
        <h2
          id="sale-cancellation-heading"
          className="text-lg font-semibold tracking-tight"
        >
          Anulación
        </h2>
      </div>

      <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
        <DetailItem
          label="Fecha de anulación"
          value={
            cancelledAtDate && sale.cancelledAt ? (
              <DateTimeStack
                date={cancelledAtDate}
                dateTime={sale.cancelledAt}
              />
            ) : (
              <NotAvailable />
            )
          }
        />
        <DetailItem
          label="Anulada por"
          value={
            sale.cancelledById ? (
              getSaleAttendeeName(sale.cancelledById, currentUser)
            ) : (
              <NotAvailable />
            )
          }
        />
        <DetailItem
          label="Motivo"
          className="sm:col-span-2 lg:col-span-1"
          value={
            sale.cancellationReason ? (
              <span className="break-words">{sale.cancellationReason}</span>
            ) : (
              <NotAvailable />
            )
          }
        />
      </dl>
    </section>
  );
}

export { SaleCancellationSection };
