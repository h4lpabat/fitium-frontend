import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  calendarDayToLocalDate,
  getBusinessCalendarDay,
} from "@/shared/utils/calendar-day";

import { useSalesListFilters } from "./use-sales-list-filters";

// A: only December 10. B: from 23:30 of December 9 to December 10 in Bogota.
const cashRegisterHistory = [
  {
    id: "cash-a",
    registerNumber: 12,
    initialAmount: 0,
    openedAt: "2026-12-10T13:00:00Z",
    closedAt: "2026-12-10T22:00:00Z",
  },
  {
    id: "cash-b",
    registerNumber: 12,
    initialAmount: 0,
    openedAt: "2026-12-10T04:30:00Z",
    closedAt: "2026-12-10T15:00:00Z",
  },
  {
    id: "cash-c",
    registerNumber: 12,
    initialAmount: 0,
    openedAt: "2026-12-08T14:00:00Z",
    closedAt: null,
  },
];
// Noon in Bogota.
const NOON_DECEMBER_10 = new Date("2026-12-10T17:00:00Z");
const NOON_DECEMBER_11 = new Date("2026-12-11T17:00:00Z");

function renderOnDecember10WithRegister(cashRegisterId: string) {
  vi.setSystemTime(NOON_DECEMBER_10);
  const rendered = renderHook(() => useSalesListFilters(cashRegisterHistory));
  act(() => rendered.result.current.setCashRegisterId(cashRegisterId));

  return rendered;
}

// 22:00 of December 7 in Bogota, already December 8 in UTC: the list must
// use the Bogota day whatever the machine time zone is.
const LATE_EVENING_IN_BOGOTA = new Date("2026-12-08T03:00:00Z");

function localDateOf(calendarDay: string): Date {
  return calendarDayToLocalDate(calendarDay) as Date;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(LATE_EVENING_IN_BOGOTA);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useSalesListFilters", () => {
  it("starts on today in Bogota, without other filters", () => {
    const { result } = renderHook(() => useSalesListFilters());

    expect(result.current.requestFilters).toEqual({
      startDate: "2026-12-07",
      endDate: "2026-12-07",
    });
    expect(result.current.hasFilters).toBe(false);
    expect(result.current.appliedDay).toBe("2026-12-07");
  });

  it("I-1: clearing the date (clicking the selected day again) keeps the previous date", () => {
    const { result } = renderHook(() => useSalesListFilters());

    act(() => result.current.setDate(localDateOf("2026-12-03")));
    act(() => result.current.setDate(undefined));
    act(() => {
      result.current.applyFilters();
    });

    expect(result.current.draft.date).toEqual(localDateOf("2026-12-03"));
    expect(result.current.requestFilters).toEqual({
      startDate: "2026-12-03",
      endDate: "2026-12-03",
    });
  });

  it("I-1: the request always carries a date range, even if the date is cleared first", () => {
    const { result } = renderHook(() => useSalesListFilters());

    act(() => result.current.setDate(undefined));
    act(() => {
      result.current.applyFilters();
    });

    expect(result.current.requestFilters.startDate).toBe("2026-12-07");
    expect(result.current.requestFilters.endDate).toBe("2026-12-07");
  });

  it("applies the picked day, cash register and status together; the user stays client-side", () => {
    const { result } = renderHook(() => useSalesListFilters());

    act(() => {
      result.current.setDate(localDateOf("2026-12-01"));
      result.current.setCashRegisterId("cash-1");
      result.current.setStatus("PAID");
      result.current.setUserId("user-2");
    });

    // Nothing is sent until «Filtrar».
    expect(result.current.requestFilters).toEqual({
      startDate: "2026-12-07",
      endDate: "2026-12-07",
    });

    act(() => {
      result.current.applyFilters();
    });

    expect(result.current.requestFilters).toEqual({
      startDate: "2026-12-01",
      endDate: "2026-12-01",
      cashRegisterId: "cash-1",
      status: "PAID",
    });
    expect(result.current.applied.userId).toBe("user-2");
    expect(result.current.hasFilters).toBe(true);
  });

  it("follows today when the page stays open past midnight and no date was picked", () => {
    const { result } = renderHook(() => useSalesListFilters());

    // 00:30 of December 8 in Bogota.
    vi.setSystemTime(new Date("2026-12-08T05:30:00Z"));
    let isSameRequest = true;
    act(() => {
      isSameRequest = result.current.applyFilters();
    });

    expect(isSameRequest).toBe(false);
    expect(result.current.requestFilters.startDate).toBe("2026-12-08");
    expect(result.current.hasFilters).toBe(false);
  });

  it("reports an unchanged request so the page can reload it once", () => {
    const { result } = renderHook(() => useSalesListFilters());

    let isSameRequest = false;
    act(() => {
      isSameRequest = result.current.applyFilters();
    });

    expect(isSameRequest).toBe(true);
  });

  it("toggles «Pendiente de cobrar» immediately and back", () => {
    const { result } = renderHook(() => useSalesListFilters());

    act(() => result.current.togglePendingOnly());

    expect(result.current.isPendingOnly).toBe(true);
    expect(result.current.requestFilters.status).toBe("PENDING");
    expect(result.current.draft.status).toBe("PENDING");

    act(() => result.current.togglePendingOnly());

    expect(result.current.isPendingOnly).toBe(false);
    expect(result.current.requestFilters.status).toBeUndefined();
  });

  it("«Pendiente de cobrar» also moves to the new Bogota day after midnight when no day was picked", () => {
    const { result } = renderHook(() => useSalesListFilters());

    // 00:30 of December 8 in Bogota.
    vi.setSystemTime(new Date("2026-12-08T05:30:00Z"));
    act(() => result.current.togglePendingOnly());

    expect(result.current.requestFilters).toEqual({
      startDate: "2026-12-08",
      endDate: "2026-12-08",
      status: "PENDING",
    });
    expect(result.current.draft.date).toEqual(localDateOf("2026-12-08"));
  });

  it("«Pendiente de cobrar» keeps a day the user picked, even after midnight", () => {
    const { result } = renderHook(() => useSalesListFilters());

    act(() => result.current.setDate(localDateOf("2026-12-03")));
    act(() => {
      result.current.applyFilters();
    });
    vi.setSystemTime(new Date("2026-12-08T05:30:00Z"));
    act(() => result.current.togglePendingOnly());

    expect(result.current.requestFilters.startDate).toBe("2026-12-03");
  });

  it("shows the previous day of the applied one", () => {
    const { result } = renderHook(() => useSalesListFilters());

    act(() => result.current.showPreviousDay());

    expect(result.current.requestFilters).toEqual({
      startDate: "2026-12-06",
      endDate: "2026-12-06",
    });
    expect(result.current.draft.date).toEqual(localDateOf("2026-12-06"));
  });

  it("resets every filter back to today in Bogota", () => {
    const { result } = renderHook(() => useSalesListFilters());

    act(() => {
      result.current.setDate(localDateOf("2026-12-01"));
      result.current.setStatus("CANCELLED");
    });
    act(() => {
      result.current.applyFilters();
    });
    act(() => result.current.resetFilters());

    expect(result.current.requestFilters).toEqual({
      startDate: "2026-12-07",
      endDate: "2026-12-07",
    });
    expect(result.current.draft.status).toBe("all");
    expect(result.current.hasFilters).toBe(false);
  });

  it("exposes the draft day as a calendar day", () => {
    const { result } = renderHook(() => useSalesListFilters());

    expect(result.current.draft.day).toBe(getBusinessCalendarDay());

    act(() => result.current.setDate(localDateOf("2026-12-09")));

    expect(result.current.draft.day).toBe("2026-12-09");
  });

  it("keeps the selected register when it was also open on the new day", () => {
    const { result } = renderOnDecember10WithRegister("cash-b");

    act(() => result.current.setDate(localDateOf("2026-12-09")));

    expect(result.current.draft.cashRegisterId).toBe("cash-b");
  });

  it("resets the register to all when it was closed on the new day", () => {
    const { result } = renderOnDecember10WithRegister("cash-a");

    act(() => result.current.setDate(localDateOf("2026-12-09")));

    expect(result.current.draft.cashRegisterId).toBe("all");
  });

  it("resets a stale register when moving to the previous day", () => {
    const { result } = renderOnDecember10WithRegister("cash-a");
    act(() => {
      result.current.applyFilters();
    });

    act(() => result.current.showPreviousDay());

    expect(result.current.draft.cashRegisterId).toBe("all");
    expect(result.current.applied.cashRegisterId).toBe("all");
  });

  it("resets a stale register when the pending toggle moves to today", () => {
    const { result } = renderOnDecember10WithRegister("cash-a");
    act(() => {
      result.current.applyFilters();
    });

    vi.setSystemTime(NOON_DECEMBER_11);
    act(() => result.current.togglePendingOnly());

    expect(result.current.draft.cashRegisterId).toBe("all");
    expect(result.current.applied.cashRegisterId).toBe("all");
  });

  it("resets a stale register when applying moves to today", () => {
    const { result } = renderOnDecember10WithRegister("cash-a");

    vi.setSystemTime(NOON_DECEMBER_11);
    act(() => {
      result.current.applyFilters();
    });

    expect(result.current.draft.cashRegisterId).toBe("all");
    expect(result.current.requestFilters.cashRegisterId).toBeUndefined();
  });
});

describe("useSalesListFilters - active filter count", () => {
  it("counts the applied filters, not the ones still being chosen", () => {
    const { result } = renderHook(() => useSalesListFilters());
    expect(result.current.activeFilterCount).toBe(0);

    act(() => {
      result.current.setDate(new Date(2026, 0, 5));
      result.current.setCashRegisterId("cash-a");
      result.current.setUserId("user-1");
      result.current.setStatus("PAID");
    });
    expect(result.current.activeFilterCount).toBe(0);

    act(() => {
      result.current.applyFilters();
    });
    expect(result.current.activeFilterCount).toBe(4);

    act(() => result.current.resetFilters());
    expect(result.current.activeFilterCount).toBe(0);
  });
});
