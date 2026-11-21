import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Button } from "@/components/ui/button";

describe("Button", () => {
  it('variant="ember" aplica la clase del CTA principal usada en las páginas', () => {
    render(<Button variant="ember">Guardar</Button>);

    const button = screen.getByRole("button", { name: "Guardar" });
    expect(button).toHaveClass(
      "bg-ember",
      "text-primary-foreground",
      "shadow-sm",
      "hover:brightness-[1.03]",
    );
    expect(button).not.toHaveClass("bg-primary");
    expect(button).toHaveAttribute("data-variant", "ember");
  });

  it("la variante por defecto no cambia", () => {
    render(<Button>Guardar</Button>);

    expect(screen.getByRole("button", { name: "Guardar" })).toHaveClass(
      "bg-primary",
      "text-primary-foreground",
      "shadow-sm",
      "hover:bg-primary/90",
    );
  });
});
