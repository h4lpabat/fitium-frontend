import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useBusinessToday } from "./use-business-today";

// 23:59:58 in Bogota (UTC-5) on 2026-12-10.
const TWO_SECONDS_BEFORE_BOGOTA_MIDNIGHT = new Date("2026-12-11T04:59:58.000Z");

describe("useBusinessToday", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: TWO_SECONDS_BEFORE_BOGOTA_MIDNIGHT });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns today's Bogota calendar day", () => {
    const { result } = renderHook(() => useBusinessToday());

    expect(result.current).toBe("2026-12-10");
  });

  it("moves to the next day right after Bogota midnight without any user action", () => {
    const { result } = renderHook(() => useBusinessToday());

    act(() => {
      vi.advanceTimersByTime(3_000);
    });

    expect(result.current).toBe("2026-12-11");
  });

  it("keeps rolling over on the following midnights", () => {
    const { result } = renderHook(() => useBusinessToday());

    act(() => {
      vi.advanceTimersByTime(3_000 + 24 * 60 * 60 * 1000);
    });

    expect(result.current).toBe("2026-12-12");
  });

  it("re-reads the day when the window regains focus (timers may sleep with the computer)", () => {
    const { result } = renderHook(() => useBusinessToday());

    // The clock jumps without the timer firing (suspended laptop).
    vi.setSystemTime(new Date("2026-12-13T15:00:00.000Z"));
    act(() => {
      window.dispatchEvent(new Event("focus"));
    });

    expect(result.current).toBe("2026-12-13");
  });
});
