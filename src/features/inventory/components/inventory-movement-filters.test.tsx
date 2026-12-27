import { screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";

import { InventoryMovementFilters } from "@/features/inventory/components/inventory-movement-filters";
import { renderWithProviders } from "@/shared/test/render";

function renderFilters() {
  return renderWithProviders(
    <InventoryMovementFilters
      products={[]}
      isLoadingProducts={false}
      productFilter="all"
      onProductFilterChange={vi.fn()}
      typeFilter="all"
      onTypeFilterChange={vi.fn()}
      startDate={new Date(2026, 8, 30)}
      onStartDateChange={vi.fn()}
      endDate={new Date(2026, 11, 13)}
      onEndDateChange={vi.fn()}
      activeCount={2}
      onClearFilters={vi.fn()}
      headingRef={createRef<HTMLHeadingElement>()}
    />,
  );
}

/**
 * Layout contract (jsdom has no layout engine, so the grid classes are the
 * observable surface): mobile stacks every field; from `sm` the two dates
 * share a row with a full-width product and type row above; the four-column
 * row only starts at `xl`, where each date column is wide enough for
 * "13 dic 2026". At `lg` (1024px) a 2/12 column was ~143px wide and the
 * selected date spilled out of the trigger.
 */
describe("InventoryMovementFilters - date fields layout", () => {
  it("keeps the dates in wide columns until xl", () => {
    renderFilters();

    const startTrigger = screen.getByRole("button", { name: /^Desde/ });
    const endTrigger = screen.getByRole("button", { name: /^Hasta/ });
    const startField = startTrigger.parentElement as HTMLElement;
    const endField = endTrigger.parentElement as HTMLElement;
    const grid = startField.parentElement as HTMLElement;

    expect(grid).toHaveClass("grid", "sm:grid-cols-2", "xl:grid-cols-12");
    expect(grid.className).not.toMatch(/\blg:grid-cols-12\b/);

    for (const dateField of [startField, endField]) {
      expect(dateField).toHaveClass("min-w-0", "xl:col-span-2");
      expect(dateField.className).not.toMatch(/\blg:col-span-/);
    }
  });

  it("gives product and type the full row between sm and xl", () => {
    renderFilters();

    const productField = screen.getByText("Producto").parentElement as HTMLElement;
    const typeField = screen.getByText("Tipo de movimiento")
      .parentElement as HTMLElement;

    expect(productField).toHaveClass("min-w-0", "sm:col-span-2", "xl:col-span-3");
    expect(typeField).toHaveClass("min-w-0", "sm:col-span-2", "xl:col-span-5");
  });
});
