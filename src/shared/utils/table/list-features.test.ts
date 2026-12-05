import type { ColumnDef } from "@tanstack/react-table";
import { describe, expect, expectTypeOf, it } from "vitest";

import {
  createListFeatures,
  type ListColumnMeta,
  type ListFeatures,
} from "@/shared/utils/table/list-features";

type Item = { id: string; name: string };
type ItemTableMeta = {
  onEditItem: (item: Item, trigger?: HTMLElement | null) => void;
};

describe("createListFeatures", () => {
  it("registra orden, filtro por columna, filtro global y paginación con sus modelos de fila", () => {
    const features = createListFeatures<ItemTableMeta>();

    expect(features).toHaveProperty("rowSortingFeature");
    expect(features).toHaveProperty("columnFilteringFeature");
    expect(features).toHaveProperty("globalFilteringFeature");
    expect(features).toHaveProperty("rowPaginationFeature");
    expect(typeof features.sortedRowModel).toBe("function");
    expect(typeof features.filteredRowModel).toBe("function");
    expect(typeof features.paginatedRowModel).toBe("function");
  });

  it("cada llamada crea modelos de fila propios (sin cachés compartidas entre tablas)", () => {
    const first = createListFeatures();
    const second = createListFeatures();

    expect(first.sortedRowModel).not.toBe(second.sortedRowModel);
    expect(first.filteredRowModel).not.toBe(second.filteredRowModel);
    expect(first.paginatedRowModel).not.toBe(second.paginatedRowModel);
  });

  it("tipa meta de tabla y de columna sin perder la inferencia (lo comprueba tsc -b)", () => {
    const features = createListFeatures<ItemTableMeta>();
    type Features = typeof features;

    expectTypeOf<Features>().toEqualTypeOf<ListFeatures<ItemTableMeta>>();

    const column: ColumnDef<Features, Item> = {
      id: "name",
      accessorKey: "name",
      meta: { className: "hidden md:table-cell", headerClassName: "text-right" },
      cell: ({ table }) => {
        expectTypeOf(table.options.meta).toEqualTypeOf<
          ItemTableMeta | undefined
        >();
        return null;
      },
    };

    expectTypeOf(column.meta).toEqualTypeOf<ListColumnMeta | undefined>();
  });
});
