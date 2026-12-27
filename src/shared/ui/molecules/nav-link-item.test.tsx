import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Tags } from "lucide-react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { NavLinkItem, navLinkItemClassName } from "./nav-link-item";

function renderNavLinkItem(isActive: boolean, onNavigate = vi.fn()) {
  render(
    <MemoryRouter>
      <NavLinkItem
        to="/categorias"
        label="Categorías"
        icon={Tags}
        isActive={isActive}
        onNavigate={onNavigate}
      />
    </MemoryRouter>,
  );
  return { onNavigate };
}

describe("NavLinkItem", () => {
  it("renders a link to its destination with its label", () => {
    renderNavLinkItem(false);

    const link = screen.getByRole("link", { name: "Categorías" });
    expect(link).toHaveAttribute("href", "/categorias");
    expect(link).not.toHaveAttribute("aria-current");
  });

  it("marks the active link as the current page", () => {
    renderNavLinkItem(true);

    expect(screen.getByRole("link", { name: "Categorías" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("notifies navigation when clicked", async () => {
    const { onNavigate } = renderNavLinkItem(false);

    await userEvent.click(screen.getByRole("link", { name: "Categorías" }));

    expect(onNavigate).toHaveBeenCalledTimes(1);
  });
});

describe("navLinkItemClassName", () => {
  it("uses the highlighted style only when active", () => {
    expect(navLinkItemClassName(true)).toContain("bg-secondary font-semibold text-secondary-foreground");
    expect(navLinkItemClassName(false)).toContain("text-muted-foreground");
    expect(navLinkItemClassName(false)).not.toContain("shadow-xs");
  });
});
