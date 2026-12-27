import { TriangleAlert } from "lucide-react";

import { MembershipDate } from "@/features/memberships";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/atoms/card";
import { DetailItem } from "@/shared/ui/atoms/detail-item";
import { MoneyAmount } from "@/shared/ui/atoms/money-amount";
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui/organisms/alert";
import { formatDisplayName } from "@/shared/utils/display-text";
import { formatCurrency } from "@/shared/utils/format";

import type { CreatedSaleOutput } from "../api/create-sale-response";
import { getSalePaymentMethodLabel } from "../utils/sale-detail";
import { getSalePaymentTypeLabel } from "../utils/sale-list";
import { formatSaleNumber } from "../utils/sale-number";

type SaleConfirmationSummaryProps = {
  createdSale: CreatedSaleOutput;
  expectedTotal: number;
};

/** Lines, payments and memberships of the sale just registered. */
function SaleConfirmationSummary({ createdSale, expectedTotal }: SaleConfirmationSummaryProps) {
  const hasDifferentTotal = createdSale.total !== expectedTotal;

  return (
    <div className="space-y-6">
      {hasDifferentTotal ? (
        <Alert variant="warning">
          <TriangleAlert aria-hidden="true" />
          <AlertTitle>El total cambió</AlertTitle>
          <AlertDescription>
            {`El servidor registró ${formatCurrency(createdSale.total)}, distinto del que se mostró al cobrar (${formatCurrency(expectedTotal)}). Cobra o devuelve la diferencia.`}
          </AlertDescription>
        </Alert>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle as="h2">Resumen</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <ul aria-label="Productos vendidos" className="space-y-3">
            {createdSale.items.map((saleLine, lineIndex) => (
              <li key={`${saleLine.productId ?? saleLine.planId}-${lineIndex}`} className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{formatDisplayName(saleLine.description)}</p>
                  <p className="text-xs text-muted-foreground tabular-nums">x{saleLine.quantity}</p>
                </div>
                <MoneyAmount amount={saleLine.subtotal} className="shrink-0 text-sm font-medium" />
              </li>
            ))}
          </ul>
          <dl className="grid gap-4 border-t border-border/60 pt-4 sm:grid-cols-2 lg:grid-cols-4">
            <DetailItem
              label="Número de venta"
              value={<span className="font-semibold tabular-nums">{formatSaleNumber(createdSale.saleNumber)}</span>}
            />
            <DetailItem label="Tipo de pago" value={getSalePaymentTypeLabel(createdSale.paymentType)} />
            <DetailItem label="Total" value={<MoneyAmount amount={createdSale.total} className="font-semibold" />} />
            <DetailItem label="Saldo pendiente" value={<MoneyAmount amount={createdSale.pendingBalance} />} />
          </dl>
          {createdSale.payments.length > 0 ? (
            <ul aria-label="Pagos recibidos" className="space-y-1 text-sm">
              {createdSale.payments.map((payment, paymentIndex) => (
                <li key={paymentIndex} className="flex justify-between gap-3">
                  <span>{getSalePaymentMethodLabel(payment.method)}</span>
                  <MoneyAmount amount={payment.amount} />
                </li>
              ))}
            </ul>
          ) : null}
        </CardContent>
      </Card>

      {createdSale.memberships.map((membership) => (
        <Card key={membership.id}>
          <CardHeader>
            <CardTitle as="h2">Membresía creada</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-4 sm:grid-cols-2">
              <DetailItem label="Desde" value={<MembershipDate value={membership.startDate} />} />
              <DetailItem label="Último día con acceso" value={<MembershipDate value={membership.endDate} isExclusiveEnd />} />
            </dl>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export { SaleConfirmationSummary };
