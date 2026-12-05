import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Button } from "@/shared/ui/atoms/button";
import { Input } from "@/shared/ui/atoms/input";
import { Select, SelectTrigger, SelectValue } from "@/shared/ui/molecules/select";

describe("Áreas táctiles de 44 px en pantallas táctiles", () => {
  it.each(["default", "xs", "sm"] as const)(
    "un botón de tamaño %s sube a 44 px",
    (size) => {
      render(<Button size={size}>Cobrar</Button>);

      expect(
        screen.getByRole("button", { name: "Cobrar" }).className,
      ).toContain("pointer-coarse:h-11");
    },
  );

  it.each(["icon", "icon-xs", "icon-sm"] as const)(
    "un botón de icono de tamaño %s sube a 44 px",
    (size) => {
      render(<Button size={size} aria-label="Editar socio" />);

      expect(
        screen.getByRole("button", { name: "Editar socio" }).className,
      ).toContain("pointer-coarse:size-11");
    },
  );

  it("un campo de texto mide 40 px como los botones y sube a 44 px", () => {
    render(<Input aria-label="Monto inicial" />);

    const field = screen.getByRole("textbox", { name: "Monto inicial" });
    expect(field).toHaveClass("h-10");
    expect(field.className).toContain("pointer-coarse:h-11");
  });

  it("un selector mide 40 px como los botones y sube a 44 px", () => {
    render(
      <Select>
        <SelectTrigger aria-label="Estado">
          <SelectValue placeholder="Todos" />
        </SelectTrigger>
      </Select>,
    );

    const trigger = screen.getByRole("combobox", { name: "Estado" });
    expect(trigger.className).toContain("data-[size=default]:h-10");
    expect(trigger.className).toContain("pointer-coarse:h-11");
  });
});
