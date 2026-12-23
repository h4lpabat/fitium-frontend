import {
  parseCashRegisterDate,
  type CashRegisterHistoryItem,
} from "@/features/cash-register";
import { getBusinessCalendarDay } from "@/shared/utils/calendar-day";

/**
 * Whether the register was open at any moment of a Bogota calendar day
 * (`YYYY-MM-DD`). Without a readable close it counts as still open.
 */
export function isCashRegisterOpenOnDay(
  cashRegister: CashRegisterHistoryItem,
  day: string,
): boolean {
  const openedAt = parseCashRegisterDate(cashRegister.openedAt);

  if (!openedAt || getBusinessCalendarDay(openedAt) > day) {
    return false;
  }

  const closedAt = parseCashRegisterDate(cashRegister.closedAt);

  return !closedAt || getBusinessCalendarDay(closedAt) >= day;
}

export function getCashRegistersOpenOnDay(
  cashRegisters: CashRegisterHistoryItem[],
  day: string,
): CashRegisterHistoryItem[] {
  return cashRegisters.filter((cashRegister) =>
    isCashRegisterOpenOnDay(cashRegister, day),
  );
}
