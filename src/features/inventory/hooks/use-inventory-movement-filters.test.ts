import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useInventoryMovementFilters } from "./use-inventory-movement-filters";

describe("useInventoryMovementFilters", () => {
  it("starts with no filters", () => {
    const { result } = renderHook(() => useInventoryMovementFilters());

    expect(result.current.productFilter).toBe("all");
    expect(result.current.typeFilter).toBe("all");
    expect(result.current.startDate).toBeUndefined();
    expect(result.current.endDate).toBeUndefined();
    expect(result.current.hasFilters).toBe(false);
    expect(result.current.activeFilterCount).toBe(0);
    expect(result.current.filters).toEqual({
      productId: undefined,
      type: undefined,
      startDate: undefined,
      endDate: undefined,
    });
    expect(result.current.filterSignature).toBe("|||");
  });

  it("maps the selections to API filters with calendar dates", () => {
    const { result } = renderHook(() => useInventoryMovementFilters());

    act(() => {
      result.current.setProductFilter("prod-1");
      result.current.setTypeFilter("SALE");
      result.current.setStartDate(new Date(2026, 2, 1, 23, 30));
      result.current.setEndDate(new Date(2026, 2, 31));
    });

    expect(result.current.hasFilters).toBe(true);
    expect(result.current.activeFilterCount).toBe(4);
    expect(result.current.filters).toEqual({
      productId: "prod-1",
      type: "SALE",
      startDate: "2026-03-01",
      endDate: "2026-03-31",
    });
    expect(result.current.filterSignature).toBe(
      "prod-1|SALE|2026-03-01|2026-03-31",
    );
  });

  it("keeps the same filters object while the selections do not change", () => {
    const { result, rerender } = renderHook(() =>
      useInventoryMovementFilters(),
    );
    const firstFilters = result.current.filters;

    rerender();

    expect(result.current.filters).toBe(firstFilters);
  });

  it("clears every filter and moves focus to the filters heading", () => {
    const { result } = renderHook(() => useInventoryMovementFilters());
    const heading = document.createElement("h2");
    heading.tabIndex = -1;
    document.body.appendChild(heading);
    result.current.filtersHeadingRef.current = heading;

    act(() => {
      result.current.setProductFilter("prod-1");
      result.current.setTypeFilter("IN");
      result.current.setStartDate(new Date(2026, 2, 1));
      result.current.setEndDate(new Date(2026, 2, 2));
    });
    act(() => {
      result.current.clearFilters();
    });

    expect(result.current.hasFilters).toBe(false);
    expect(result.current.productFilter).toBe("all");
    expect(result.current.typeFilter).toBe("all");
    expect(result.current.startDate).toBeUndefined();
    expect(result.current.endDate).toBeUndefined();
    expect(document.activeElement).toBe(heading);

    heading.remove();
  });
});
