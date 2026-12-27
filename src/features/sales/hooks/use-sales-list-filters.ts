import { useMemo, useRef, useState } from "react";

import type { CashRegisterHistoryItem } from "@/features/cash-register";
import {
  addCalendarDays,
  calendarDayToLocalDate,
  getBusinessCalendarDay,
  localDateToCalendarDay,
} from "@/shared/utils/calendar-day";

import type { SaleListRangeFilters } from "../api/sale.api";
import type { SaleStatus } from "../types/sale";
import { ALL_USERS } from "../utils/sale-list";
import { isCashRegisterOpenOnDay } from "../utils/sale-list-cash-registers";

export type SaleListStatusFilter = SaleStatus | "all";

/** Value of the "all cash registers" option. */
export const ALL_CASH_REGISTERS = "all";

export type SaleListFilterValues = {
  /** Bogota calendar day (`YYYY-MM-DD`): the list always has one. */
  day: string;
  cashRegisterId: string;
  userId: string;
  status: SaleListStatusFilter;
};

function createDefaultFilters(businessToday: string): SaleListFilterValues {
  return {
    day: businessToday,
    cashRegisterId: ALL_CASH_REGISTERS,
    userId: ALL_USERS,
    status: "all",
  };
}

/** Params for `GET /sales`: the day is always sent, as start and end. */
function toRequestFilters(filters: SaleListFilterValues): SaleListRangeFilters {
  return {
    startDate: filters.day,
    endDate: filters.day,
    ...(filters.cashRegisterId !== ALL_CASH_REGISTERS && {
      cashRegisterId: filters.cashRegisterId,
    }),
    ...(filters.status !== "all" && { status: filters.status }),
  };
}

/**
 * The filters on another day: the selected cash register is kept only if it
 * was open that day, otherwise the list would come back empty.
 */
function moveToDay(
  filters: SaleListFilterValues,
  day: string,
  cashRegisters: CashRegisterHistoryItem[],
): SaleListFilterValues {
  const isStillOpen = cashRegisters.some(
    (cashRegister) =>
      cashRegister.id === filters.cashRegisterId &&
      isCashRegisterOpenOnDay(cashRegister, day),
  );

  return {
    ...filters,
    day,
    cashRegisterId: isStillOpen ? filters.cashRegisterId : ALL_CASH_REGISTERS,
  };
}

/** Local `Date` shown by the date picker for a (always valid) calendar day. */
function toPickerDate(calendarDay: string): Date {
  return calendarDayToLocalDate(calendarDay) ?? new Date();
}

function isSameRequest(
  first: SaleListFilterValues,
  second: SaleListFilterValues,
): boolean {
  return (
    JSON.stringify(toRequestFilters(first)) ===
    JSON.stringify(toRequestFilters(second))
  );
}

/**
 * Filters of the daily sales list: an editable draft and the applied filters.
 * The day starts on today in Bogota and, until the user picks another one,
 * follows "today" when filters are applied after midnight. A date can never
 * be cleared: the list must never ask for every sale in the database.
 */
export function useSalesListFilters(
  cashRegisters: CashRegisterHistoryItem[] = [],
) {
  const [businessToday, setBusinessToday] = useState(() =>
    getBusinessCalendarDay(),
  );
  const [hasPickedDay, setHasPickedDay] = useState(false);
  const [draft, setDraft] = useState(() => createDefaultFilters(businessToday));
  const [applied, setApplied] = useState(draft);
  const filtersHeadingRef = useRef<HTMLHeadingElement>(null);
  const draftDate = useMemo(() => toPickerDate(draft.day), [draft.day]);

  const isPendingOnly = applied.status === "PENDING";
  const activeFilterCount = [
    applied.day !== businessToday,
    applied.cashRegisterId !== ALL_CASH_REGISTERS,
    applied.userId !== ALL_USERS,
    applied.status !== "all",
  ].filter(Boolean).length;

  function setDate(date: Date | undefined) {
    // Clicking the selected day again in the picker returns `undefined`:
    // the previous day is kept.
    if (!date) {
      return;
    }

    setHasPickedDay(true);
    const pickedDay = localDateToCalendarDay(date);
    setDraft((current) => moveToDay(current, pickedDay, cashRegisters));
  }

  function setCashRegisterId(cashRegisterId: string) {
    setDraft((current) => ({ ...current, cashRegisterId }));
  }

  function setUserId(userId: string) {
    setDraft((current) => ({ ...current, userId }));
  }

  function setStatus(status: SaleListStatusFilter) {
    setDraft((current) => ({ ...current, status }));
  }

  /**
   * Applies the draft with the current Bogota "today". Returns `true` when the
   * server request does not change, so the page reloads it once.
   */
  function applyFilters(): boolean {
    const currentBusinessToday = getBusinessCalendarDay();
    const nextApplied = hasPickedDay
      ? draft
      : moveToDay(draft, currentBusinessToday, cashRegisters);

    setBusinessToday(currentBusinessToday);
    setDraft(nextApplied);
    setApplied(nextApplied);

    return isSameRequest(applied, nextApplied);
  }

  function resetFilters() {
    const currentBusinessToday = getBusinessCalendarDay();
    const defaults = createDefaultFilters(currentBusinessToday);

    setBusinessToday(currentBusinessToday);
    setHasPickedDay(false);
    setDraft(defaults);
    setApplied(defaults);
    // «Limpiar filtros» disappears once there are no filters: focus goes back
    // to the filters heading instead of falling onto <body>.
    filtersHeadingRef.current?.focus();
  }

  /**
   * Quick action: toggles between every sale and the ones still owed. Like
   * «Filtrar», it follows the current Bogota "today" unless a day was picked.
   */
  function togglePendingOnly() {
    const nextStatus: SaleListStatusFilter = isPendingOnly ? "all" : "PENDING";

    if (hasPickedDay) {
      setDraft((current) => ({ ...current, status: nextStatus }));
      setApplied((current) => ({ ...current, status: nextStatus }));
      return;
    }

    const currentBusinessToday = getBusinessCalendarDay();
    const moveToToday = (current: SaleListFilterValues) =>
      moveToDay(
        { ...current, status: nextStatus },
        currentBusinessToday,
        cashRegisters,
      );

    setBusinessToday(currentBusinessToday);
    setDraft(moveToToday);
    setApplied(moveToToday);
  }

  /** Empty-state action: the day before the applied one. */
  function showPreviousDay() {
    const previousDay = addCalendarDays(applied.day, -1) ?? applied.day;

    setHasPickedDay(true);
    const moveToPreviousDay = (current: SaleListFilterValues) =>
      moveToDay(current, previousDay, cashRegisters);
    setDraft(moveToPreviousDay);
    setApplied(moveToPreviousDay);
  }

  return {
    draft: {
      date: draftDate,
      day: draft.day,
      cashRegisterId: draft.cashRegisterId,
      userId: draft.userId,
      status: draft.status,
    },
    applied,
    appliedDay: applied.day,
    requestFilters: toRequestFilters(applied),
    filterSignature: JSON.stringify(applied),
    filtersHeadingRef,
    activeFilterCount,
    hasFilters: activeFilterCount > 0,
    isPendingOnly,
    setDate,
    setCashRegisterId,
    setUserId,
    setStatus,
    applyFilters,
    resetFilters,
    togglePendingOnly,
    showPreviousDay,
  };
}
