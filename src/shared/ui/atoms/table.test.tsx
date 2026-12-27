import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./table";

function renderPlansTable() {
  render(
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Plan</TableHead>
          <TableHead>Precio</TableHead>
          <TableHead>Estado</TableHead>
          <TableHead>Acciones</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell cardSlot="title">Mensual</TableCell>
          <TableCell cardSlot="highlight">$ 80.000</TableCell>
          <TableCell cardLabel="Estado">Activo</TableCell>
          <TableCell cardSlot="actions">Editar</TableCell>
        </TableRow>
      </TableBody>
    </Table>,
  );
}

describe("Table shown as cards on narrow screens", () => {
  // Changing `display` removes the native table semantics in some browsers.
  it("declares its table roles explicitly", () => {
    renderPlansTable();

    expect(screen.getByRole("table")).toHaveAttribute("role", "table");
    expect(screen.getAllByRole("rowgroup")[1]).toHaveAttribute("role", "rowgroup");
    expect(screen.getAllByRole("row")[1]).toHaveAttribute("role", "row");
    expect(screen.getByRole("cell", { name: "Activo" })).toHaveAttribute("role", "cell");
    expect(screen.getByRole("columnheader", { name: "Plan" })).toHaveAttribute(
      "role",
      "columnheader",
    );
  });

  it("carries the column name in the cell, because the header row is hidden", () => {
    renderPlansTable();

    expect(screen.getByRole("cell", { name: "Activo" })).toHaveAttribute(
      "data-card-label",
      "Estado",
    );
  });

  it("places each cell in its slot of the card", () => {
    renderPlansTable();

    expect(
      screen.getAllByRole("cell").map((cell) => cell.getAttribute("data-card-slot")),
    ).toEqual(["title", "highlight", "detail", "actions"]);
  });
});
