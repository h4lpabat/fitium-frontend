import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { SortableTableHeader } from "@/shared/ui/molecules/sortable-table-header";
import { Table } from "@/shared/ui/atoms/table";
import { useListTable } from "@/shared/hooks/use-list-table";

import { people, personColumns, personFeatures } from "./test-fixtures";

function Harness() {
  const { table } = useListTable({
    features: personFeatures,
    columns: personColumns,
    data: people,
    getRowId: (row) => row.id,
  });

  return (
    <Table>
      <SortableTableHeader table={table} />
    </Table>
  );
}

/** Clases que bajan el contraste del icono (opacidad o color con /NN). */
const LOW_CONTRAST = /(^|\s)(opacity-\d+|[\w-]+\/\d+)(\s|$)/;

describe("SortableTableHeader", () => {
  it("renderiza un encabezado de columna por columna", () => {
    render(<Harness />);

    expect(screen.getAllByRole("columnheader")).toHaveLength(2);
  });

  it("la columna ordenable tiene un botón y aria-sort que sigue asc → desc → asc", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const th = screen.getByRole("columnheader", { name: /Nombre/ });
    const button = within(th).getByRole("button", { name: /Nombre/ });

    expect(button).toHaveAttribute("type", "button");
    expect(th).toHaveAttribute("aria-sort", "none");

    await user.click(button);
    expect(th).toHaveAttribute("aria-sort", "ascending");

    await user.click(button);
    expect(th).toHaveAttribute("aria-sort", "descending");

    await user.click(button);
    expect(th).toHaveAttribute("aria-sort", "ascending");
  });

  it("se puede ordenar con el teclado", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const th = screen.getByRole("columnheader", { name: /Nombre/ });

    await user.tab();
    expect(within(th).getByRole("button")).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(th).toHaveAttribute("aria-sort", "ascending");
  });

  it("la columna no ordenable no tiene botón ni aria-sort", () => {
    render(<Harness />);
    const th = screen.getByRole("columnheader", { name: "Estado" });

    expect(within(th).queryByRole("button")).not.toBeInTheDocument();
    expect(th).not.toHaveAttribute("aria-sort");
  });

  it("aplica meta.headerClassName al encabezado", () => {
    render(<Harness />);

    expect(screen.getByRole("columnheader", { name: "Estado" })).toHaveClass(
      "hidden",
      "md:table-cell",
    );
  });

  it("los iconos de orden son decorativos y no usan opacidad (contraste ≥ 3:1)", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const th = screen.getByRole("columnheader", { name: /Nombre/ });
    const button = within(th).getByRole("button");

    const assertIcon = () => {
      const icons = th.querySelectorAll("svg");
      expect(icons).toHaveLength(1);
      expect(icons[0]).toHaveAttribute("aria-hidden", "true");
      expect(icons[0].getAttribute("class") ?? "").not.toMatch(LOW_CONTRAST);
    };

    assertIcon(); // sin ordenar
    await user.click(button);
    assertIcon(); // asc
    await user.click(button);
    assertIcon(); // desc
  });
});
