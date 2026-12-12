import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDashboardFilters } from "./use-dashboard-filters";

describe("useDashboardFilters", () => {
  beforeEach(() => {
    // 23:59:58 in Bogota on 2026-12-10.
    vi.useFakeTimers({ now: new Date("2026-12-11T04:59:58.000Z") });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("starts with the last 30 Bogota days (today included) grouped by day", () => {
    const { result } = renderHook(() => useDashboardFilters());

    expect(result.current.preset).toBe("30d");
    expect(result.current.granularity).toBe("day");
    expect(result.current.range).toEqual({ startDate: "2026-11-11", endDate: "2026-12-10" });
  });

  it("changes the range with the preset and keeps the granularity independent", () => {
    const { result } = renderHook(() => useDashboardFilters());

    act(() => result.current.setPreset("7d"));
    act(() => result.current.setGranularity("week"));

    expect(result.current.range).toEqual({ startDate: "2026-12-04", endDate: "2026-12-10" });
    expect(result.current.granularity).toBe("week");
  });

  it("rolls the range over after midnight so today's activity is included", () => {
    const { result } = renderHook(() => useDashboardFilters());
    const rangeBeforeMidnight = result.current.range;

    act(() => {
      vi.advanceTimersByTime(3_000);
    });

    expect(result.current.range).toEqual({ startDate: "2026-11-12", endDate: "2026-12-11" });
    expect(result.current.range).not.toBe(rangeBeforeMidnight);
  });

  it("keeps the same range object while the day does not change (stable query keys)", () => {
    const { result, rerender } = renderHook(() => useDashboardFilters());
    const firstRange = result.current.range;

    rerender();

    expect(result.current.range).toBe(firstRange);
  });
});
