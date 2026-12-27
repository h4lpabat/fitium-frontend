import { Receipt, ReceiptText } from "lucide-react";

import { formatSaleNumber } from "@/features/sales";
import {
  Button,
  MoneyAmount,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui";
import { EmptyState } from "@/shared/ui/molecules/state-view";
import { formatDate } from "@/shared/utils/format";
import type { CustomerSale } from "@/features/customers/types/customer-history";
import { parseCustomerHistoryDate } from "@/features/customers/utils/customer-history";

import {
  CustomerHistoryDate,
  CustomerSaleStatusBadge,
  CustomerSaleTypeBadge,
} from "./customer-history-values";

type CustomerSalesHistorySectionProps = {
  sales: CustomerSale[];
  /** Recibe la venta y el botón pulsado para devolverle el foco al cerrar. */
  onSelectSale: (sale: CustomerSale, trigger: HTMLElement) => void;
};

/** Ventas del cliente: fecha, tipo, total, saldo, estado y detalle. */
function CustomerSalesHistorySection({
  sales,
  onSelectSale,
}: CustomerSalesHistorySectionProps) {
  return (
    <section aria-labelledby="customer-sales-heading" className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2
            id="customer-sales-heading"
            className="text-lg font-semibold tracking-tight"
          >
            Historial de ventas
          </h2>
          <p className="text-sm text-muted-foreground">
            Ventas registradas a nombre del cliente.
          </p>
        </div>

        {sales.length > 0 ? (
          <p className="text-sm text-muted-foreground">
            {sales.length === 1 ? "1 venta" : `${sales.length} ventas`}
          </p>
        ) : null}
      </div>

      {sales.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="Sin ventas registradas"
          description="Cuando registres una venta para este cliente, aparecerá aquí."
          compact
        />
      ) : (
        <Table>
          <TableCaption className="sr-only">
            Historial de ventas del cliente
          </TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead>Número</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead className="text-right">Saldo</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sales.map((sale) => {
              const date = parseCustomerHistoryDate(sale.createdAt);
              const dateLabel = date ? ` del ${formatDate(date)}` : "";

              return (
                <TableRow key={sale.id}>
                  <TableCell cardSlot="title" className="font-medium whitespace-nowrap tabular-nums">
                    {formatSaleNumber(sale.saleNumber)}
                  </TableCell>
                  <TableCell cardLabel="Fecha">
                    <CustomerHistoryDate value={sale.createdAt} withTime />
                  </TableCell>
                  <TableCell cardLabel="Tipo">
                    <CustomerSaleTypeBadge type={sale.paymentType} />
                  </TableCell>
                  <TableCell cardSlot="highlight" className="text-right font-medium">
                    <MoneyAmount amount={sale.total} />
                  </TableCell>
                  <TableCell cardLabel="Saldo" className="text-right">
                    <MoneyAmount
                      amount={sale.pendingBalance}
                      tone={sale.pendingBalance > 0 ? "negative" : "positive"}
                    />
                  </TableCell>
                  <TableCell cardLabel="Estado">
                    <CustomerSaleStatusBadge status={sale.status} />
                  </TableCell>
                  <TableCell cardSlot="actions" className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Ver detalles de la venta${dateLabel}`}
                      onClick={(event) =>
                        onSelectSale(sale, event.currentTarget)
                      }
                    >
                      <Receipt aria-hidden="true" />
                      Ver detalles
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </section>
  );
}

export { CustomerSalesHistorySection };
