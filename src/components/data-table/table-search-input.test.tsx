import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { TableSearchInput } from "@/components/data-table/table-search-input";

describe("TableSearchInput", () => {
  it("tiene nombre accesible y placeholder propios (UI_RULES 11)", () => {
    render(
      <TableSearchInput
        value=""
        onChange={() => undefined}
        label="Buscar categorías"
        placeholder="Buscar categorías…"
      />,
    );

    const input = screen.getByRole("textbox", { name: "Buscar categorías" });
    expect(input).toHaveAttribute("placeholder", "Buscar categorías…");
    expect(input).toHaveClass("pl-9");
  });

  it("es controlado y entrega el texto tecleado", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    function Controlled() {
      const [value, setValue] = useState("");
      return (
        <TableSearchInput
          value={value}
          onChange={(next) => {
            onChange(next);
            setValue(next);
          }}
          label="Buscar"
          placeholder="Buscar…"
        />
      );
    }

    render(<Controlled />);
    await user.type(screen.getByRole("textbox"), "ana");

    expect(onChange).toHaveBeenLastCalledWith("ana");
    expect(screen.getByRole("textbox")).toHaveValue("ana");
  });

  it("la lupa es decorativa y el contenedor sigue UI_RULES 7.11", () => {
    const { container } = render(
      <TableSearchInput
        value=""
        onChange={() => undefined}
        label="Buscar"
        placeholder="Buscar…"
      />,
    );

    const wrapper = container.firstElementChild;
    expect(wrapper).toHaveClass("relative", "w-full", "sm:w-56");
    const icon = container.querySelector("svg");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(icon).toHaveClass(
      "absolute",
      "top-1/2",
      "left-3",
      "size-4",
      "-translate-y-1/2",
      "text-muted-foreground",
    );
  });
});
