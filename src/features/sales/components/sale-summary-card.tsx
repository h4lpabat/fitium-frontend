import { formatCashRegisterNumber } from "@/features/cash-register";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  DateTimeStack,
  DetailItem,
} from "@/shared/ui";
import { parseApiDate } from "@/shared/utils/date";
import { formatPersonName } from "@/shared/utils/display-text";

import type { SaleDetailOutput } from "../api/sale-response";
import { SaleCustomerValue } from "./sale-customer-value";
import {
  SaleListPaymentTypeBadge,
  SaleListStatusBadge,
} from "./sale-list-values";

type SaleSummaryCardProps = {
  sale: SaleDetailOutput;
};

/** Customer, date, attendee, register, payment type and status of a sale. */
function SaleSummaryCard({ sale }: SaleSummaryCardProps) {
  const createdAtDate = parseApiDate(sale.createdAt);

  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">Resumen de la venta</CardTitle>
        <CardDescription>
          Cliente, fecha, responsable y estado de la venta.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
          <DetailItem
            label="Cliente"
            value={<SaleCustomerValue customerId={sale.customerId} />}
          />
          <DetailItem
            label="Fecha y hora"
            value={
              createdAtDate && sale.createdAt ? (
                <DateTimeStack date={createdAtDate} dateTime={sale.createdAt} />
              ) : (
                <span className="text-muted-foreground">—</span>
              )
            }
          />
          <DetailItem
            label="Atendió"
            value={formatPersonName(sale.userName)}
          />
          <DetailItem
            label="Caja"
            value={
              <span className="tabular-nums">
                {formatCashRegisterNumber(sale.cashRegisterNumber)}
              </span>
            }
          />
          <DetailItem
            label="Tipo de pago"
            value={<SaleListPaymentTypeBadge paymentType={sale.paymentType} />}
          />
          <DetailItem
            label="Estado"
            value={<SaleListStatusBadge status={sale.status} />}
          />
        </dl>
      </CardContent>
    </Card>
  );
}

export { SaleSummaryCard };
