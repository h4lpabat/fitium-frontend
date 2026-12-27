import {
  formatCashRegisterNumber,
  type CashRegisterHistoryItem,
} from "@/features/cash-register";
import { calendarDayToLocalDate } from "@/shared/utils/calendar-day";
import { formatShortDate } from "@/shared/utils/format";

import {
  ALL_CASH_REGISTERS,
  type SaleListFilterValues,
  type SaleListStatusFilter,
} from "../hooks/use-sales-list-filters";
import {
  ALL_USERS,
  getSaleUserFallbackName,
  type SaleListUserOption,
} from "./sale-list";

const SALE_STATUS_FILTER_LABELS: Record<SaleListStatusFilter, string> = {
  all: "Todos",
  PAID: "Pagadas",
  PENDING: "Pendientes",
  CANCELLED: "Canceladas",
};

type SaleListFilterNames = {
  cashRegisters: CashRegisterHistoryItem[];
  users: SaleListUserOption[];
};

/** The applied filters in one line: "27 dic 2026 · Caja C-0020 · Pagadas". */
function getSaleListFilterSummary(
  { day, cashRegisterId, userId, status }: SaleListFilterValues,
  { cashRegisters, users }: SaleListFilterNames,
): string {
  const date = calendarDayToLocalDate(day);
  const parts = [date ? formatShortDate(date) : day];

  if (cashRegisterId !== ALL_CASH_REGISTERS) {
    const cashRegister = cashRegisters.find(({ id }) => id === cashRegisterId);
    parts.push(
      cashRegister
        ? `Caja ${formatCashRegisterNumber(cashRegister.registerNumber)}`
        : "Caja seleccionada",
    );
  }
  if (userId !== ALL_USERS) {
    parts.push(
      users.find(({ id }) => id === userId)?.name ?? getSaleUserFallbackName(userId),
    );
  }
  if (status !== "all") parts.push(SALE_STATUS_FILTER_LABELS[status]);

  return parts.join(" · ");
}

export { getSaleListFilterSummary, SALE_STATUS_FILTER_LABELS };
