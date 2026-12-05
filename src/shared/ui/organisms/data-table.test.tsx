import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { DataTable, type DataTableColumn } from "@/shared/ui/organisms/data-table";

type Member = { id: string; name: string; visits: number };

const members: Member[] = Array.from({ length: 12 }, (_, index) => ({
  id: `member-${index + 1}`,
  name: `Socio ${String.fromCharCode(76 - index)}`,
  visits: (index * 7) % 12,
}));

const columns: DataTableColumn<Member>[] = [
  {
    id: "name",
    header: "Nombre",
    cell: (member) => member.name,
    sortable: true,
    sortValue: (member) => member.name,
  },
  {
    id: "visits",
    header: "Visitas",
    cell: (member) => member.visits,
    sortable: true,
    sortValue: (member) => member.visits,
  },
  { id: "id", header: "Código", cell: (member) => member.id },
];

function renderTable(rows: Member[] = members) {
  const user = userEvent.setup();
  render(
    <DataTable
      data={rows}
      columns={columns}
      getRowId={(member) => member.id}
      title="Socios"
      description="Listado de socios."
      searchable
      searchValue={(member) => member.name}
      pageSize={5}
      caption="Tabla de socios"
      emptyAction={<button type="button">Crear socio</button>}
    />,
  );
  return { user };
}

function getBodyNames() {
  const [, ...bodyRows] = screen.getAllByRole("row");
  return bodyRows.map(
    (row) => within(row).getAllByRole("cell")[0]?.textContent ?? "",
  );
}

describe("DataTable", () => {
  it("renders the header, the first page and the range", () => {
    renderTable();

    expect(screen.getByRole("heading", { name: "Socios" })).toBeInTheDocument();
    expect(screen.getByText("Listado de socios.")).toBeInTheDocument();
    expect(screen.getByRole("table", { name: "Tabla de socios" })).toBeInTheDocument();
    expect(getBodyNames()).toEqual([
      "Socio L",
      "Socio K",
      "Socio J",
      "Socio I",
      "Socio H",
    ]);
    expect(screen.getByRole("status")).toHaveTextContent("Mostrando 1–5 de 12");
  });

  it("sorts ascending, then descending, and exposes aria-sort", async () => {
    const { user } = renderTable();
    const nameHeader = screen.getByRole("columnheader", { name: /Nombre/ });
    expect(nameHeader).toHaveAttribute("aria-sort", "none");
    expect(
      screen.getByRole("columnheader", { name: "Código" }),
    ).not.toHaveAttribute("aria-sort");

    await user.click(within(nameHeader).getByRole("button"));
    expect(nameHeader).toHaveAttribute("aria-sort", "ascending");
    expect(getBodyNames()[0]).toBe("Socio A");

    await user.click(within(nameHeader).getByRole("button"));
    expect(nameHeader).toHaveAttribute("aria-sort", "descending");
    expect(getBodyNames()[0]).toBe("Socio L");
  });

  it("sorts numeric values numerically", async () => {
    const { user } = renderTable();
    const visitsHeader = screen.getByRole("columnheader", { name: /Visitas/ });

    await user.click(within(visitsHeader).getByRole("button"));

    const [, ...bodyRows] = screen.getAllByRole("row");
    const visits = bodyRows.map(
      (row) => within(row).getAllByRole("cell")[1]?.textContent,
    );
    expect(visits).toEqual(["0", "1", "2", "3", "4"]);
  });

  it("paginates and resets to the first page when searching", async () => {
    const { user } = renderTable();

    await user.click(screen.getByRole("button", { name: "Ir a la página 3" }));
    expect(getBodyNames()).toEqual(["Socio B", "Socio A"]);
    expect(screen.getByRole("status")).toHaveTextContent("Mostrando 11–12 de 12");

    await user.type(screen.getByRole("textbox", { name: "Buscar…" }), "socio");
    expect(screen.getByRole("status")).toHaveTextContent("Mostrando 1–5 de 12");
  });

  it("filters case-insensitively and shows the empty state", async () => {
    const { user } = renderTable();
    const searchBox = screen.getByRole("textbox", { name: "Buscar…" });

    await user.type(searchBox, "SOCIO k");
    expect(getBodyNames()).toEqual(["Socio K"]);

    await user.clear(searchBox);
    await user.type(searchBox, "zzz");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getByText("Sin resultados")).toBeInTheDocument();
    expect(
      screen.getByText("No hay datos que coincidan con los filtros actuales."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Crear socio" })).toBeInTheDocument();
  });
});
