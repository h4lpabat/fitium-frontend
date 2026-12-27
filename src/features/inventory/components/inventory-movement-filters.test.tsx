import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { InventoryMovementFilters } from "@/features/inventory/components/inventory-movement-filters";
import { renderWithProviders } from "@/shared/test/render";

function renderFilters({ activeDateCount = 0, hasFilters = false } = {}) {
  const onClearFilters = vi.fn();
  const view = renderWithProviders(
    <InventoryMovementFilters
      products={[]}
      isLoadingProducts={false}
      productFilter="all"
      onProductFilterChange={vi.fn()}
      startDate={activeDateCount > 0 ? new Date(2026, 8, 30) : undefined}
      onStartDateChange={vi.fn()}
      endDate={undefined}
      onEndDateChange={vi.fn()}
      activeDateCount={activeDateCount}
      hasFilters={hasFilters}
      onClearFilters={onClearFilters}
      sortToggle={null}
    />,
  );
  return { ...view, onClearFilters };
}

describe("InventoryMovementFilters", () => {
  it("opens and closes the dates on phones with one button", async () => {
    const { user } = renderFilters();
    const toggle = screen.getByRole("button", { name: "Fechas" });
    const dates = document.getElementById(toggle.getAttribute("aria-controls")!);

    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(dates).toContainElement(screen.getByRole("button", { name: /^Desde/ }));

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  it("says how many dates are applied even with them closed", () => {
    renderFilters({ activeDateCount: 1, hasFilters: true });

    expect(screen.getByRole("button", { name: "Fechas (1)" })).toBeInTheDocument();
  });

  it("offers to clear only when there is something to clear", async () => {
    const { unmount } = renderFilters();
    expect(screen.queryByRole("button", { name: "Limpiar filtros" })).toBeNull();
    unmount();

    const { user, onClearFilters } = renderFilters({ hasFilters: true });
    await user.click(screen.getByRole("button", { name: "Limpiar filtros" }));
    expect(onClearFilters).toHaveBeenCalledTimes(1);
  });
});
