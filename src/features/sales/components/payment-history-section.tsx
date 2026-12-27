import { ReceiptText } from "lucide-react";
import { useMemo } from "react";

import {
  DateTimeStack,
  EmptyState,
  MoneyAmount,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui";
import { parseApiDate } from "@/shared/utils/date";

import type { SalePaymentOutput } from "../api/sale-response";
import {
  getSalePaymentMethodLabel,
  sortPaymentsNewestFirst,
} from "../utils/sale-detail";

type PaymentHistorySectionProps = {
  payments: SalePaymentOutput[];
};

function PaymentDate({ createdAt }: { createdAt: string | null }) {
  const paymentDate = parseApiDate(createdAt);

  if (!paymentDate || !createdAt) {
    return <span className="text-muted-foreground">—</span>;
  }

  return <DateTimeStack date={paymentDate} dateTime={createdAt} />;
}

/** Payments registered for the sale, newest first. */
function PaymentHistorySection({ payments }: PaymentHistorySectionProps) {
  const sortedPayments = useMemo(
    () => sortPaymentsNewestFirst(payments),
    [payments],
  );

  return (
    <section aria-labelledby="payment-history-heading" className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="space-y-1">
          <h2
            id="payment-history-heading"
            className="text-lg font-semibold tracking-tight"
          >
            Pagos registrados
          </h2>
          <p className="text-sm text-muted-foreground">
            Pagos y abonos aplicados a esta venta.
          </p>
        </div>

        {payments.length > 0 ? (
          <p className="text-sm text-muted-foreground tabular-nums">
            {payments.length === 1 ? "1 pago" : `${payments.length} pagos`}
          </p>
        ) : null}
      </div>

      {payments.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="Sin pagos registrados"
          description="Esta venta todavía no tiene pagos. Cuando se registre un abono, aparecerá aquí."
          compact
        />
      ) : (
        <Table>
          <TableCaption className="sr-only">
            Historial de pagos de la venta
          </TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead>Fecha</TableHead>
              <TableHead>Método</TableHead>
              <TableHead className="text-right">Monto</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedPayments.map((payment) => (
              <TableRow key={payment.id}>
                <TableCell cardLabel="Fecha">
                  <PaymentDate createdAt={payment.createdAt} />
                </TableCell>
                <TableCell cardSlot="title" className="font-medium">
                  {getSalePaymentMethodLabel(payment.method)}
                </TableCell>
                <TableCell cardSlot="highlight" className="text-right font-medium">
                  <MoneyAmount amount={payment.amount} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  );
}

export { PaymentHistorySection };
