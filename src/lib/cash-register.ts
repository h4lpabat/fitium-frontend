import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatSignedCurrency,
  formatTime,
  roundCurrency,
} from "@/lib/format";
import type {
  CashRegisterHistoryItem,
  CashRegisterHistoryRow,
} from "@/types/cash-register.type";

export function parseCashRegisterDate(value?: string | null): Date | null {
  if (!value) {
    return null;
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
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
  ]
    .join(" ")
    .toLocaleLowerCase("es");
}
