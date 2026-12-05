import type { ColumnDef } from "@tanstack/react-table";
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { createListFeatures } from "@/shared/utils/table/list-features";
import { useListTable } from "@/shared/hooks/use-list-table";

type Person = { id: string; name: string; active: boolean };
type PersonMeta = { onEdit: (person: Person) => void };

const features = createListFeatures<PersonMeta>();

const collator = new Intl.Collator("es", { sensitivity: "base" });

const columns: Array<ColumnDef<typeof features, Person>> = [
  {
    id: "name",
    accessorKey: "name",
    header: "Nombre",
    sortFn: (a, b) => collator.compare(a.original.name, b.original.name),
  },
  {
    id: "status",
    accessorFn: (row) => (row.active ? "Activo" : "Inactivo"),
    header: "Estado",
    enableSorting: false,
  },
];

// 23 filas: 3 páginas de 10, 5 páginas de 5.
const NAMES = [
  "Ana Torres",
  "Mariana López",
  "Bruno Díaz",
  "Carla Ruiz",
  "Daniel Pérez",
  "Elena Gómez",
  "Fabián Rojas",
  "Gabriela Soto",
  "Héctor Vargas",
  "Inés Castro",
  "Julián Mora",
  "Karen Ortiz",
  "Luis Herrera",
  "Mónica Silva",
  "Nicolás Peña",
  "Olga Ramos",
  "Pablo Medina",
  "Quique Navarro",
  "Rosa Fuentes",
  "Sergio Campos",
  "Tatiana Rivas",
  "Úrsula León",
  "Víctor Molina",
];

const people: Person[] = NAMES.map((name, index) => ({
  id: `p-${index + 1}`,
  name,
  active: index % 3 !== 0,
}));

const getSearchText = (person: Person) =>
  [person.name, person.active ? "activo" : "inactivo"].join(" ");

function pageNames(table: ReturnType<typeof useListTable<Person, PersonMeta>>["table"]) {
  return table.getRowModel().rows.map((row) => row.original.name);
}

type HookProps = {
  data?: Person[];
  pageSize?: number;
  filterKey?: string;
};

function renderList(initial: HookProps = {}) {
  return renderHook(
    ({ data = people, pageSize, filterKey }: HookProps) =>
      useListTable({
        features,
        columns,
        data,
        getRowId: (row) => row.id,
        getSearchText,
        pageSize,
        filterKey,
        meta: { onEdit: () => undefined },
      }),
    { initialProps: initial },
  );
}

describe("useListTable", () => {
  it("pagina de 10 en 10 por defecto", () => {
    const { result } = renderList();

    expect(result.current.table.getPageCount()).toBe(3);
    expect(result.current.table.getRowModel().rows).toHaveLength(10);
    expect(result.current.table.state.pagination).toEqual({
      pageIndex: 0,
      pageSize: 10,
    });
  });

  it("admite pageSize 5 (Productos)", () => {
    const { result } = renderList({ pageSize: 5 });

    expect(result.current.table.getPageCount()).toBe(5);
    expect(result.current.table.getRowModel().rows).toHaveLength(5);
  });

  it("ordena asc → desc → asc sin quitar el orden", () => {
    const { result } = renderList();
    const toggle = () =>
      act(() => {
        result.current.table.getColumn("name")?.toggleSorting();
      });

    toggle();
    expect(result.current.table.getColumn("name")?.getIsSorted()).toBe("asc");
    expect(pageNames(result.current.table)[0]).toBe("Ana Torres");

    toggle();
    expect(result.current.table.getColumn("name")?.getIsSorted()).toBe("desc");
    expect(pageNames(result.current.table)[0]).toBe("Víctor Molina");

    toggle();
    expect(result.current.table.getColumn("name")?.getIsSorted()).toBe("asc");
  });

  it("acepta un orden inicial (p. ej. más recientes primero)", () => {
    const { result } = renderHook(() =>
      useListTable({
        features,
        columns,
        data: people,
        getRowId: (row) => row.id,
        initialSorting: [{ id: "name", desc: true }],
      }),
    );

    expect(pageNames(result.current.table)[0]).toBe("Víctor Molina");
  });

  it("busca por inicio de palabra, sin tildes ni mayúsculas", () => {
    const { result } = renderList();

    act(() => result.current.setSearch("ana"));
    expect(result.current.search).toBe("ana");
    expect(result.current.hasSearch).toBe(true);
    // «Mariana» contiene «ana» pero no empieza por ella.
    expect(pageNames(result.current.table)).toEqual(["Ana Torres"]);

    act(() => result.current.setSearch("URSU"));
    expect(pageNames(result.current.table)).toEqual(["Úrsula León"]);

    act(() => result.current.setSearch("activo"));
    // «activo» no encuentra «inactivo».
    expect(result.current.table.getFilteredRowModel().rows).toHaveLength(15);
  });

  it("una búsqueda solo con espacios no cuenta como búsqueda", () => {
    const { result } = renderList();

    act(() => result.current.setSearch("   "));
    expect(result.current.hasSearch).toBe(false);
    expect(result.current.table.getFilteredRowModel().rows).toHaveLength(23);
  });

  it("vuelve a la primera página al buscar", () => {
    const { result } = renderList();

    act(() => result.current.table.setPageIndex(2));
    expect(result.current.table.state.pagination.pageIndex).toBe(2);

    act(() => result.current.setSearch("a"));
    expect(result.current.table.state.pagination.pageIndex).toBe(0);
  });

  it("vuelve a la primera página cuando cambian los filtros externos (filterKey)", () => {
    const { result, rerender } = renderList({ filterKey: "all" });

    act(() => result.current.table.setPageIndex(1));
    expect(result.current.table.state.pagination.pageIndex).toBe(1);

    rerender({ filterKey: "all" });
    expect(result.current.table.state.pagination.pageIndex).toBe(1);

    rerender({ filterKey: "category-2" });
    expect(result.current.table.state.pagination.pageIndex).toBe(0);
  });

  it("resetPage vuelve a la primera página", () => {
    const { result } = renderList();

    act(() => result.current.table.setPageIndex(2));
    act(() => result.current.resetPage());
    expect(result.current.table.state.pagination.pageIndex).toBe(0);
  });

  it("si los datos se reducen, no se queda en una página que ya no existe", () => {
    const { result, rerender } = renderList();

    act(() => result.current.table.setPageIndex(2));
    rerender({ data: people.slice(0, 12) });

    expect(result.current.table.state.pagination.pageIndex).toBe(1);
    expect(pageNames(result.current.table)).toEqual([
      "Julián Mora",
      "Karen Ortiz",
    ]);
  });

  it("pasa meta a la tabla", () => {
    const onEdit = vi.fn();
    const { result } = renderHook(() =>
      useListTable({
        features,
        columns,
        data: people,
        getRowId: (row) => row.id,
        meta: { onEdit },
      }),
    );

    result.current.table.options.meta?.onEdit(people[0]);
    expect(onEdit).toHaveBeenCalledWith(people[0]);
  });

  it("memoiza el filtro global mientras getSearchText sea la misma función", () => {
    const { result, rerender } = renderList();
    const firstFilterFn = result.current.table.options.globalFilterFn;

    rerender({});
    expect(result.current.table.options.globalFilterFn).toBe(firstFilterFn);
  });

  it("si getSearchText cambia, el filtro usa el nuevo extractor", () => {
    const byName = (person: Person) => person.name;
    const byStatus = (person: Person) =>
      person.active ? "activo" : "inactivo";
    const { result, rerender } = renderHook(
      ({ extractor }: { extractor: (person: Person) => string }) =>
        useListTable({
          features,
          columns,
          data: people,
          getRowId: (row) => row.id,
          getSearchText: extractor,
        }),
      { initialProps: { extractor: byName } },
    );
    const firstFilterFn = result.current.table.options.globalFilterFn;

    act(() => result.current.setSearch("inactivo"));
    expect(result.current.table.getFilteredRowModel().rows).toHaveLength(0);

    rerender({ extractor: byStatus });
    expect(result.current.table.options.globalFilterFn).not.toBe(
      firstFilterFn,
    );
    // TanStack recalcula el filtrado cuando cambia la búsqueda o los datos.
    act(() => result.current.setSearch("inac"));
    expect(result.current.table.getFilteredRowModel().rows).toHaveLength(8);
  });
});
