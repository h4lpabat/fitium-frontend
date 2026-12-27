import { queryKeys } from "@/shared/api/query-keys";
import type { PaymentMethod } from "@/features/sales";
import type { CashRegisterSummary } from "@/features/cash-register/api/cash-register-summary-response";

export const OPEN_CASH_REGISTER_QUERY_KEY = queryKeys.cashRegisters.open();
export const CASH_REGISTER_HISTORY_QUERY_KEY = queryKeys.cashRegisters.history();

export type CashRegisterStatus = "OPEN" | "CLOSED";

export type CashRegister = {
  id: string;
  /** Consecutive number, the same on every screen (shown as C-0012). */
  registerNumber: number;
  initialAmount: number;
  openedAt: string;
};

export type CashRegisterHistoryItem = CashRegister & {
  status?: CashRegisterStatus;
  closedAt?: string | null;
  expectedAmount?: number | null;
  countedAmount?: number | null;
};

export type CashRegisterHistoryRow = CashRegisterHistoryItem & {
  resolvedStatus?: CashRegisterStatus;
};

/** Close response: what the server stored when it closed the register. */
export type ClosedCashRegister = CashRegister & {
  expectedAmount?: number | null;
  countedAmount?: number | null;
  /** countedAmount - expectedAmount: negative = shortage, positive = surplus. */
  difference?: number | null;
};

/**
 * What the close page needs, read from the register summary: while the
 * register is open, `expectedAmount` is the expected cash right now (initial
 * amount + cash payments); once closed, the amount stored at closing.
 */
export type CashRegisterCloseDetail = {
  id: string;
  registerNumber: number;
  status: CashRegisterStatus;
  openedAt: string;
  closedAt: string | null;
  initialAmount: number;
  /** Cash payments of sales that are not cancelled. */
  cashMovement: number;
  expectedAmount: number | null;
  countedAmount: number | null;
};

export type { CashRegisterSummary } from "@/features/cash-register/api/cash-register-summary-response";

export type CashRegisterMovementKind =
  | "CASH_SALE"
  | "INITIAL_PAYMENT"
  | "INSTALLMENT_PAYMENT"
  | "NO_PAYMENT_SALE";

export type CashRegisterMovement = {
  id: string;
  kind: CashRegisterMovementKind;
  saleId: string;
  /** Consecutive number of the sale. */
  saleNumber: number;
  occurredAt: string | null;
  /** Integer COP collected. An installments sale without payment is worth 0. */
  amount: number;
  method: PaymentMethod | null;
  /**
   * Payment of a cancelled sale: listed for traceability, never added up
   * (the backend summary, expected cash and close leave it out).
   */
  isExcludedFromTotals: boolean;
};

export type CashRegisterShift = {
  summary: CashRegisterSummary;
  movements: CashRegisterMovement[];
  /**
   * `false` when the shift's sales kept changing while they were read: a sale
   * may be missing from the movements (offer a reload).
   */
  areSalesComplete: boolean;
};

export type CloseRegister = {};
