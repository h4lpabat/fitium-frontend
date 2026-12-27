import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { FilterPanel, type FilterPanelProps } from "./filter-panel";

function renderPanel(props: Partial<FilterPanelProps> = {}) {
  return render(
    <FilterPanel
      titleId="filters-title"
      description="Acota la lista."
      summary="27 dic 2026"
      activeCount={0}
      {...props}
    >
      <button type="submit">Consultar</button>
    </FilterPanel>,
  );
}

const getToggle = () => screen.getByRole("button", { name: /^Filtros/ });

describe("FilterPanel", () => {
  it("starts closed and opens and closes from its button", async () => {
    const user = userEvent.setup();
    renderPanel();
    const toggle = getToggle();
    const content = document.getElementById(
      toggle.getAttribute("aria-controls")!,
    );

    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(content).toHaveClass("max-lg:hidden");

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(content).not.toHaveClass("max-lg:hidden");

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  // Buttons move 1px while pressed. That `translate` would shrink the pressable
  // area to the button itself, and pressing the title would do nothing.
  it("does not move its button while pressed", () => {
    renderPanel();

    expect(getToggle()).toHaveClass("active:translate-none");
    expect(getToggle()).not.toHaveClass("active:translate-y-px");
  });

  it("says how many filters are active", () => {
    const { rerender } = renderPanel();
    expect(getToggle()).toHaveAccessibleName("Filtros");

    rerender(
      <FilterPanel
        titleId="filters-title"
        description="Acota la lista."
        summary="Pagadas"
        activeCount={1}
      >
        campos
      </FilterPanel>,
    );
    expect(getToggle()).toHaveAccessibleName("Filtros (1 activo)");

    rerender(
      <FilterPanel
        titleId="filters-title"
        description="Acota la lista."
        summary="Pagadas"
        activeCount={2}
      >
        campos
      </FilterPanel>,
    );
    expect(getToggle()).toHaveAccessibleName("Filtros (2 activos)");
  });

  it("shows what is applied without opening it", () => {
    renderPanel();

    expect(screen.getByText("27 dic 2026")).toBeInTheDocument();
  });

  it("applies, closes and returns the focus to its button on submit", async () => {
    const user = userEvent.setup();
    const handleSubmit = vi.fn();
    renderPanel({ onSubmit: handleSubmit });

    await user.click(getToggle());
    await user.click(screen.getByRole("button", { name: "Consultar" }));

    expect(handleSubmit).toHaveBeenCalledOnce();
    expect(getToggle()).toHaveAttribute("aria-expanded", "false");
    expect(getToggle()).toHaveFocus();
  });

  it("offers to clear only when there are active filters", async () => {
    const user = userEvent.setup();
    const handleClear = vi.fn();
    const { unmount } = renderPanel({ onClear: handleClear });
    expect(
      screen.queryByRole("button", { name: "Limpiar filtros" }),
    ).not.toBeInTheDocument();
    unmount();

    renderPanel({ onClear: handleClear, activeCount: 1 });
    await user.click(screen.getByRole("button", { name: "Limpiar filtros" }));
    expect(handleClear).toHaveBeenCalledOnce();
  });
});
