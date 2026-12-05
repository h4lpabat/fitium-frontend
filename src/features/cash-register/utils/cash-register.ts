import { parseApiDate } from "@/shared/utils/date";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatSignedCurrency,
  formatTime,
  roundCurrency,
} from "@/shared/utils/format";
import { toSearchDateText } from "@/shared/utils/table/search-filter";
import type {
  CashRegisterHistoryItem,
  CashRegisterHistoryRow,
} from "@/features/cash-register/types/cash-register.type";

export function parseCashRegisterDate(value?: string | null): Date | null {
  return parseApiDate(value);
}

export function getCashRegisterDifference(
  register: CashRegisterHistoryItem,
): number | null {
  if (
    register.expectedAmount == null ||
    register.countedAmount == null ||
    !Number.isFinite(register.expectedAmount) ||
    !Number.isFinite(register.countedAmount)
  ) {
    return null;
  }

  return roundCurrency(register.countedAmount - register.expectedAmount);
}

export function getCashRegisterSearchValue(register: CashRegisterHistoryRow) {
  const openedAt = parseCashRegisterDate(register.openedAt);
  const closedAt = parseCashRegisterDate(register.closedAt);
  const difference = getCashRegisterDifference(register);

  return [
    openedAt ? formatDate(openedAt) : "",
    openedAt ? formatTime(openedAt) : "",
    openedAt ? formatDateTime(openedAt) : "",
    openedAt ? toSearchDateText(openedAt) : "",
    register.resolvedStatus === "OPEN"
      ? "abierta"
      : register.resolvedStatus === "CLOSED"
        ? "cerrada"
        : "sin estado",
    formatCurrency(register.initialAmount),
    difference === null ? "" : formatSignedCurrency(difference),
    closedAt ? formatDate(closedAt) : "",
    closedAt ? formatTime(closedAt) : "",
    closedAt ? formatDateTime(closedAt) : "",
    closedAt ? toSearchDateText(closedAt) : "",
  ].join(" ");
}
