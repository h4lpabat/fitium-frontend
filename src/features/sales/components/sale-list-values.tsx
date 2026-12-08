import { Badge } from "@/shared/ui";

import type { SalePaymentType, SaleStatus } from "../types/sale";
import { getSalePaymentTypeLabel } from "../utils/sale-list";

const SALE_STATUS_BADGES = {
  PAID: { label: "Pagada", variant: "success" },
  PENDING: { label: "Pendiente", variant: "warning" },
  CANCELLED: { label: "Cancelada", variant: "destructive" },
} as const;

function SaleListStatusBadge({ status }: { status: SaleStatus }) {
  const badge = SALE_STATUS_BADGES[status];

  return <Badge variant={badge.variant}>{badge.label}</Badge>;
}

function SaleListPaymentTypeBadge({
  paymentType,
}: {
  paymentType: SalePaymentType;
}) {
  return (
    <Badge variant={paymentType === "INSTALLMENTS" ? "info" : "muted"}>
      {getSalePaymentTypeLabel(paymentType)}
    </Badge>
  );
}

export { SaleListPaymentTypeBadge, SaleListStatusBadge };
