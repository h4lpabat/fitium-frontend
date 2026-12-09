import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useLastKnownValue } from "./use-last-known-value";

describe("useLastKnownValue", () => {
  it("returns the current value while it is defined", () => {
    const first = ["plan-1"];
    const second = ["plan-2"];
    const { result, rerender } = renderHook(
      ({ value }: { value: string[] | undefined }) => useLastKnownValue(value),
      { initialProps: { value: first } },
    );

    expect(result.current).toBe(first);

    rerender({ value: second });

    expect(result.current).toBe(second);
  });

  it("keeps the last defined value when the current one becomes undefined", () => {
    const plans = ["plan-1"];
    const { result, rerender } = renderHook(
      ({ value }: { value: string[] | undefined }) => useLastKnownValue(value),
      { initialProps: { value: plans as string[] | undefined } },
    );

    rerender({ value: undefined });

    expect(result.current).toBe(plans);
  });

  it("is undefined until a value is known", () => {
    const { result } = renderHook(() => useLastKnownValue(undefined));

    expect(result.current).toBeUndefined();
  });
});
