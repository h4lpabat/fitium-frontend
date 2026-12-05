export const OPEN_CASH_REGISTER_QUERY_KEY = ["cash-registers", "open"] as const;
export const CASH_REGISTER_HISTORY_QUERY_KEY = [
  "cash-registers",
  "history",
] as const;

export type CashRegisterStatus = "OPEN" | "CLOSED";

export type CashRegister = {
  id: string;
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

export type CashRegisterDetail = CashRegisterHistoryItem & {
  expectedAmount: number | null;
};

export type CloseRegister = {};
