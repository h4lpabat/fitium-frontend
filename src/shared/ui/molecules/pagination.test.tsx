import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PaginationLink } from "@/shared/ui/molecules/pagination";

describe("PaginationLink", () => {
  it("la página activa usa el verde suave, no el verde sólido de la acción principal", () => {
    render(
      <PaginationLink isActive aria-label="Página 2">
        2
      </PaginationLink>,
    );

    const activePage = screen.getByRole("button", { name: "Página 2" });
    expect(activePage).toHaveAttribute("aria-current", "page");
    expect(activePage).toHaveAttribute("data-variant", "secondary");
  });

  it("las páginas inactivas son neutras", () => {
    render(<PaginationLink aria-label="Página 3">3</PaginationLink>);

    expect(screen.getByRole("button", { name: "Página 3" })).toHaveAttribute(
      "data-variant",
      "ghost",
    );
  });
});
