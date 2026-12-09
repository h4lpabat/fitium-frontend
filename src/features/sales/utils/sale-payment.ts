import type { SalePaymentType, SaleStatus } from "../types/sale";
import type { OpenRegisterCheck } from "./sale-cancellation";

/** Sale fields that decide whether it accepts a payment. */
export type SalePaymentEligibilityFields = {
  paymentType: SalePaymentType;
  status: SaleStatus;
  pendingBalance: number;
};

/**
 * Whether a payment can be registered now (backend
 * `RegisterInstallmentPaymentUseCase`): an installments sale, still pending
 * with balance, and any open register (the payment goes to the register that
 * is open, not necessarily the sale's one).
 */
export type SalePaymentAvailability =
  | "allowed"
  | "not-installments"
  | "cancelled"
  | "paid"
  | "no-open-register"
  | "checking"
  | "check-failed";

/** Sale-level rule only: installments, pending and with balance left. */
export function canSaleReceivePayment(sale: SalePaymentEligibilityFields): boolean {
  return (
    sale.paymentType === "INSTALLMENTS" &&
    sale.status === "PENDING" &&
    sale.pendingBalance > 0
  );
}

export function getSalePaymentAvailability(
  sale: SalePaymentEligibilityFields,
  openRegisterCheck: OpenRegisterCheck,
): SalePaymentAvailability {
  if (sale.paymentType !== "INSTALLMENTS") {
    return "not-installments";
  }
  if (sale.status === "CANCELLED") {
    return "cancelled";
  }
  if (!canSaleReceivePayment(sale)) {
    return "paid";
  }

  if (openRegisterCheck.openRegisterId !== undefined) {
    return openRegisterCheck.openRegisterId === null
      ? "no-open-register"
      : "allowed";
  }

  return openRegisterCheck.hasCheckFailed ? "check-failed" : "checking";
}

/** Route of the payment screen of a sale. */
export function getRegisterPaymentPath(saleId: string): string {
  return `/ventas/${encodeURIComponent(saleId)}/abono`;
}
