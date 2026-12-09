import type { SaleDetailOutput } from "../api/sale-response";

/**
 * Whether the sale can be cancelled now (backend `CancelSaleUseCase`): only
 * while the register where it was sold is still open. As a single register
 * can be open at a time, that is "the open register is the sale's one".
 */
export type SaleCancellationAvailability =
  | "allowed"
  | "already-cancelled"
  | "register-closed"
  | "checking"
  | "check-failed";

/** What is known about the open register. */
export type OpenRegisterCheck = {
  isChecking: boolean;
  hasCheckFailed: boolean;
  /** Open register id; `null` when none is open; `undefined` if not known. */
  openRegisterId: string | null | undefined;
};

export function getSaleCancellationAvailability(
  sale: Pick<SaleDetailOutput, "status" | "cashRegisterId">,
  openRegisterCheck: OpenRegisterCheck,
): SaleCancellationAvailability {
  if (sale.status === "CANCELLED") {
    return "already-cancelled";
  }

  if (openRegisterCheck.openRegisterId !== undefined) {
    return openRegisterCheck.openRegisterId === sale.cashRegisterId
      ? "allowed"
      : "register-closed";
  }

  if (openRegisterCheck.hasCheckFailed) {
    return "check-failed";
  }

  return "checking";
}
