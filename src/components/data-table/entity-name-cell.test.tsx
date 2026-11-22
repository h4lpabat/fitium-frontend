import { render, screen } from "@testing-library/react";
import { Tag } from "lucide-react";
import { describe, expect, it } from "vitest";

import { EntityNameCell } from "@/components/data-table/entity-name-cell";

describe("EntityNameCell", () => {
  it("muestra el nombre destacado con una baldosa de icono decorativa", () => {
    const { container } = render(<EntityNameCell icon={Tag} name="Bebidas" />);

    const name = screen.getByText("Bebidas");
    expect(name).toHaveClass("font-medium", "text-foreground");
    const tile = container.querySelector('[aria-hidden="true"]');
    expect(tile).toHaveClass("size-9", "rounded-xl");
    expect(tile?.querySelector("svg")).not.toBeNull();
  });

  it("sin subtítulo el nombre no se trunca (categorías y planes)", () => {
    render(<EntityNameCell icon={Tag} name="Un nombre muy largo" />);

    expect(screen.getByText("Un nombre muy largo")).not.toHaveClass(
      "truncate",
    );
  });

  it("con subtítulo trunca ambas líneas y aplica la clase del subtítulo (productos)", () => {
    render(
      <EntityNameCell
        icon={Tag}
        name="Agua 500 ml"
        subtitle="Bebidas"
        subtitleClassName="sm:hidden"
      />,
    );

    expect(screen.getByText("Agua 500 ml")).toHaveClass("truncate");
    const subtitle = screen.getByText("Bebidas");
    expect(subtitle).toHaveClass(
      "truncate",
      "text-xs",
      "text-muted-foreground",
      "sm:hidden",
    );
  });
});
