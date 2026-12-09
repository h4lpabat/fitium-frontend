// Public API of the cash-register feature: the only entry point other features may import.
export { useCashRegisterHistoryQuery } from "./hooks/use-cash-register-history-query";
export type { CashRegisterHistoryItem } from "./types/cash-register.type";
export { parseCashRegisterDate } from "./utils/cash-register";
