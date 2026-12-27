import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { ListDataTable } from "@/shared/ui/organisms/list-data-table";
import { useListTable } from "@/shared/hooks/use-list-table";

import {
  getPersonSearchText,
  people,
  personColumns,
  personFeatures,
  type Person,
} from "@/shared/ui/molecules/test-fixtures";

type HarnessProps = {
  data?: Person[];
  pageSize?: number;
  filterKey?: string;
  caption?: string;
  busy?: boolean;
  withSearch?: boolean;
  actions?: ReactNode;
  emptyAction?: ReactNode;
};

function Harness({
  data = people,
  pageSize,
  filterKey,
  caption,
  busy,
  withSearch = true,
  actions,
  emptyAction,
}: HarnessProps) {
  const list = useListTable({
    features: personFeatures,
    columns: personColumns,
    data,
    getRowId: (row) => row.id,
    getSearchText: withSearch ? getPersonSearchText : undefined,
    pageSize,
    filterKey,
  });

  return (
    <ListDataTable
      list={list}
      title="Listado de personas"
      description="Gestiona las personas registradas."
      headingProps={{ id: "people-title", tabIndex: -1 }}
      caption={caption}
      search={
        withSearch
          ? { label: "Buscar personas", placeholder: "Buscar personas…" }
          : undefined
      }
      actions={actions}
      busy={busy}
      empty={{
        title: list.hasSearch ? "Sin resultados" : "Sin personas",
        description: list.hasSearch
          ? "No hay personas que coincidan con la búsqueda."
          : "No hay personas para mostrar.",
        action: emptyAction,
      }}
    />
  );
}

/** Texto «Mostrando X–Y de N» del pie (no la región de estado). */
function paginationRange() {
  return screen.getByText(/^Mostrando/, { selector: "p:not([role=status])" });
}

function bodyRows() {
  const [, body] = screen.getAllByRole("rowgroup");
  return within(body).getAllByRole("row");
}

describe("ListDataTable", () => {
  it("contenedor de UI_RULES 7.5 con cabecera interna (título h2, subtítulo, búsqueda)", () => {
    const { container } = render(<Harness />);
    const section = container.querySelector('[data-slot="data-table"]');

    expect(section?.tagName).toBe("SECTION");
    expect(section).toHaveClass(
      "overflow-hidden",
      "rounded-2xl",
      "bg-card",
      "shadow-sm",
    );
    const heading = screen.getByRole("heading", {
      level: 2,
      name: "Listado de personas",
    });
    expect(heading).toHaveAttribute("id", "people-title");
    expect(heading).toHaveAttribute("tabindex", "-1");
    expect(
      screen.getByText("Gestiona las personas registradas."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("textbox", { name: "Buscar personas" }),
    ).toBeInTheDocument();
  });

  it("muestra 10 filas por página por defecto y 5 con pageSize=5", () => {
    const { unmount } = render(<Harness />);
    expect(bodyRows()).toHaveLength(10);
    expect(paginationRange()).toHaveTextContent(
      "Mostrando 1–10 de 23",
    );
    unmount();

    render(<Harness pageSize={5} />);
    expect(bodyRows()).toHaveLength(5);
    expect(paginationRange()).toHaveTextContent(
      "Mostrando 1–5 de 23",
    );
    expect(
      screen.getByRole("button", { name: "Ir a la página 4" }),
    ).toBeInTheDocument();
  });

  it("aplica meta.className a las celdas", () => {
    render(<Harness />);

    const cells = within(bodyRows()[0]).getAllByRole("cell");
    expect(cells[1]).toHaveClass("text-right");
  });

  it("el caption es opcional (solo categorías y planes lo tienen)", () => {
    const { container, unmount } = render(<Harness />);
    expect(container.querySelector("caption")).toBeNull();
    unmount();

    render(<Harness caption="Listado de personas" />);
    const table = screen.getByRole("table", { name: "Listado de personas" });
    expect(table.querySelector("caption")).toHaveClass("sr-only");
  });

  it("hay una sola región role=status (TableStatus) y la paginación no anuncia", () => {
    render(<Harness />);

    const statuses = screen.getAllByRole("status");
    expect(statuses).toHaveLength(1);
    expect(statuses[0]).toHaveAttribute("data-slot", "table-status");
    expect(paginationRange()).not.toHaveAttribute("aria-live");
  });

  it("anuncia el cambio de página (rango visible) en la región de estado", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const status = screen.getByRole("status");

    expect(status).toHaveTextContent("Mostrando 1–10 de 23 resultados");

    await user.click(screen.getByRole("button", { name: "Ir a la página 2" }));
    expect(bodyRows()[0]).toHaveTextContent("Julián Mora");
    expect(screen.getByRole("status")).toBe(status);
    expect(status).toHaveTextContent("Mostrando 11–20 de 23 resultados");

    await user.click(screen.getByRole("button", { name: "Ir a la página 3" }));
    expect(status).toHaveTextContent("Mostrando 21–23 de 23 resultados");
  });

  it("con una sola página anuncia solo el recuento", () => {
    render(<Harness data={people.slice(0, 3)} />);

    expect(screen.getByRole("status")).toHaveTextContent(/^3 resultados$/);
  });

  it("buscar filtra por inicio de palabra, vuelve a la página 1 y lo anuncia", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByRole("button", { name: "Ir a la página 3" }));
    await user.type(screen.getByRole("textbox"), "ana");

    expect(bodyRows()).toHaveLength(1);
    expect(bodyRows()[0]).toHaveTextContent("Ana Torres");
    expect(screen.getByRole("status")).toHaveTextContent(/^1 resultado$/);
    expect(paginationRange()).toHaveTextContent(
      "Mostrando 1–1 de 1",
    );
  });

  it("sin coincidencias muestra el estado vacío por búsqueda y lo anuncia una sola vez", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const status = screen.getByRole("status");

    await user.type(screen.getByRole("textbox"), "zzz");

    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getByText("Sin resultados")).toBeInTheDocument();
    expect(
      screen.getByText("No hay personas que coincidan con la búsqueda."),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(screen.getByRole("status")).toBe(status);
    expect(status).toHaveTextContent("Sin resultados para «zzz»");
  });

  it("el estado vacío admite una acción (p. ej. Limpiar filtros)", () => {
    render(
      <Harness
        data={[]}
        withSearch={false}
        emptyAction={<button type="button">Limpiar filtros</button>}
      />,
    );

    expect(
      screen.getByText("Sin personas", {
        selector: '[data-slot="empty-title"]',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Limpiar filtros" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Sin personas");
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("renderiza acciones extra en la cabecera (filtros, selects)", () => {
    render(<Harness actions={<button type="button">Filtrar</button>} />);

    const header = screen.getByRole("heading", { level: 2 }).closest("header");
    expect(
      within(header as HTMLElement).getByRole("button", { name: "Filtrar" }),
    ).toBeInTheDocument();
  });

  it("al cambiar los filtros externos vuelve a la página 1", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Harness filterKey="all" />);

    await user.click(screen.getByRole("button", { name: "Ir a la página 2" }));
    rerender(<Harness filterKey="open" />);

    expect(bodyRows()[0]).toHaveTextContent("Ana Torres");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Mostrando 1–10 de 23 resultados",
    );
  });

  it("mientras recarga marca aria-busy y muestra «Actualizando…» sin otra región viva", () => {
    const { container, rerender } = render(<Harness busy />);
    const section = container.querySelector('[data-slot="data-table"]');

    expect(section).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("Actualizando…")).toBeInTheDocument();
    expect(screen.getAllByRole("status")).toHaveLength(1);

    rerender(<Harness />);
    expect(section).toHaveAttribute("aria-busy", "false");
    expect(screen.queryByText("Actualizando…")).not.toBeInTheDocument();
  });

  it("ordenar desde la cabecera reordena las filas de la página", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByRole("button", { name: /Nombre/ }));
    expect(bodyRows()[0]).toHaveTextContent("Ana Torres");
    await user.click(screen.getByRole("button", { name: /Nombre/ }));
    expect(bodyRows()[0]).toHaveTextContent("Víctor Molina");
  });

  it("names each cell with its column, for the cards of narrow screens", () => {
    render(<Harness />);
    const firstRowCells = within(screen.getAllByRole("row")[1]).getAllByRole(
      "cell",
    );

    expect(
      firstRowCells.map((cell) => cell.getAttribute("data-card-label")),
    ).toEqual(["Nombre", "Estado"]);
  });

  it("offers the sort control only when there is something to sort", () => {
    const { rerender } = render(<Harness />);
    expect(
      screen.getByRole("combobox", { name: "Ordenar por" }),
    ).toBeInTheDocument();

    rerender(<Harness data={people.slice(0, 1)} />);
    expect(
      screen.queryByRole("combobox", { name: "Ordenar por" }),
    ).not.toBeInTheDocument();
  });
});
