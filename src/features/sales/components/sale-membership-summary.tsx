import { CreditCard } from "lucide-react";

import type { Customer } from "@/features/customers";
import { Badge } from "@/shared/ui/atoms/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/atoms/card";
import { DetailItem } from "@/shared/ui/atoms/detail-item";
import { MoneyAmount } from "@/shared/ui/atoms/money-amount";
import { formatDisplayName } from "@/shared/utils/display-text";

import type { SaleCartLine } from "../types/sale-cart";
import { getSaleCustomerDisplayName } from "../utils/sale-customer";

type SaleMembershipSummaryProps = {
  planLine: SaleCartLine;
  customer: Customer | null;
};

/**
 * The membership the sale will create. Its dates are set by the server when
 * registering (a renewal starts when the current membership ends).
 */
function SaleMembershipSummary({ planLine, customer }: SaleMembershipSummaryProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">Membresía a crear</CardTitle>
        <CardDescription>
          Se crea al confirmar, de contado o a plazos. Si el cliente ya tiene una membresía vigente,
          la nueva empieza cuando esa termine.
        </CardDescription>
        <CardAction>
          <Badge variant="info">
            <CreditCard aria-hidden="true" />
            Plan incluido
          </Badge>
        </CardAction>
      </CardHeader>
      <CardContent>
        <dl className="grid gap-4 rounded-2xl bg-muted/30 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <DetailItem label="Plan" value={formatDisplayName(planLine.entry.name)} />
          <DetailItem label="Duración" value={planLine.entry.detail} />
          <DetailItem label="Precio" value={<MoneyAmount amount={planLine.entry.price} className="font-semibold" />} />
          <DetailItem label="Cliente" value={customer ? getSaleCustomerDisplayName(customer) : "Falta elegirlo"} />
        </dl>
      </CardContent>
    </Card>
  );
}

export { SaleMembershipSummary };
