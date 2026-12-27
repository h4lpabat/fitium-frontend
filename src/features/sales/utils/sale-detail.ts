import { parseApiDate } from "@/shared/utils/date";
import { formatDisplayName } from "@/shared/utils/display-text";

import type {
  SaleItemOutput,
  SalePaymentOutput,
} from "../api/sale-response";

const PAYMENT_METHOD_LABELS: Record<SalePaymentOutput["method"], string> = {
  CASH: "Efectivo",
  CARD: "Tarjeta",
  TRANSFER: "Transferencia",
};

/** Money received through the registered payments of the sale. */
export function getSaleRegisteredPaymentsAmount(
  payments: SalePaymentOutput[],
): number {
  return payments.reduce(
    (paidAmount, payment) => paidAmount + payment.amount,
    0,
  );
}

export function getSalePaymentMethodLabel(
  method: SalePaymentOutput["method"],
): string {
  return PAYMENT_METHOD_LABELS[method];
}

/** Plan name of a membership: the description of the line that sold it. */
export function getSaleMembershipPlanName(
  items: SaleItemOutput[],
  planId: string,
): string {
  const planLine = items.find((saleItem) => saleItem.planId === planId);

  return planLine ? formatDisplayName(planLine.description) : "Plan de membresía";
}

function getPaymentTimestamp(payment: SalePaymentOutput): number {
  return parseApiDate(payment.createdAt)?.getTime() ?? Number.NEGATIVE_INFINITY;
}

/** Newest payment first; payments without a date go last. */
export function sortPaymentsNewestFirst(
  payments: SalePaymentOutput[],
): SalePaymentOutput[] {
  return [...payments].sort(
    (firstPayment, secondPayment) =>
      getPaymentTimestamp(secondPayment) - getPaymentTimestamp(firstPayment),
  );
}
