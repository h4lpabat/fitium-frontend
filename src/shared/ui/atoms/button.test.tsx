import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Button } from "@/shared/ui/atoms/button";

describe("Button", () => {
  it("la variante por defecto es la acción principal sólida de marca, sin degradado", () => {
    render(<Button>Guardar</Button>);

    const button = screen.getByRole("button", { name: "Guardar" });
    expect(button).toHaveAttribute("data-variant", "default");
    expect(button).toHaveClass("bg-primary", "text-primary-foreground");
    expect(button.className).not.toContain("bg-ember");
  });
});
