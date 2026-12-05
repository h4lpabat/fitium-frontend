import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useCurrentDateTime } from "./use-current-date-time";

describe("useCurrentDateTime", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-21T15:30:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("starts with the current date and time", () => {
    const { result } = renderHook(() => useCurrentDateTime(30_000));

    expect(result.current.toISOString()).toBe("2026-11-21T15:30:00.000Z");
  });

  it("refreshes only once each interval elapses", () => {
    const { result } = renderHook(() => useCurrentDateTime(30_000));

    act(() => vi.advanceTimersByTime(29_999));
    expect(result.current.toISOString()).toBe("2026-11-21T15:30:00.000Z");

    act(() => vi.advanceTimersByTime(1));
    expect(result.current.toISOString()).toBe("2026-11-21T15:30:30.000Z");
  });

  it("stops refreshing after unmount", () => {
    const clearIntervalSpy = vi.spyOn(window, "clearInterval");
    const { unmount } = renderHook(() => useCurrentDateTime(30_000));

    unmount();

    expect(clearIntervalSpy).toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
});
