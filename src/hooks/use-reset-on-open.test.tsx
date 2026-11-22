import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useResetOnOpen } from "./use-reset-on-open";

describe("useResetOnOpen", () => {
  it("resetea con los valores al abrir", () => {
    const reset = vi.fn();
    const { rerender } = renderHook(
      ({ open }) => useResetOnOpen(open, { name: "A" }, reset),
      { initialProps: { open: false } },
    );
    expect(reset).not.toHaveBeenCalled();
    rerender({ open: true });
    expect(reset).toHaveBeenCalledTimes(1);
    expect(reset).toHaveBeenCalledWith({ name: "A" });
  });

  it("resetea si ya nace abierto", () => {
    const reset = vi.fn();
    renderHook(() => useResetOnOpen(true, { name: "A" }, reset));
    expect(reset).toHaveBeenCalledTimes(1);
  });

  it("no resetea al cerrar ni mientras sigue abierto", () => {
    const reset = vi.fn();
    const { rerender } = renderHook(
      ({ open, values }) => useResetOnOpen(open, values, reset),
      { initialProps: { open: true, values: { name: "A" } } },
    );
    rerender({ open: true, values: { name: "B" } });
    rerender({ open: false, values: { name: "B" } });
    expect(reset).toHaveBeenCalledTimes(1);
  });
});
