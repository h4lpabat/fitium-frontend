import type { ReactTable, RowData } from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";

import type { EmptyTableMeta, ListFeatures } from "@/shared/utils/table/list-features";
import { TableHead, TableHeader, TableRow } from "@/shared/ui/atoms/table";

type SortableTableHeaderProps<
  TData extends RowData,
  TTableMeta extends object = EmptyTableMeta,
> = {
  table: ReactTable<ListFeatures<TTableMeta>, TData>;
};

function toAriaSort(sorted: false | "asc" | "desc") {
  if (sorted === "asc") return "ascending";
  if (sorted === "desc") return "descending";
  return "none";
}

/**
 * `thead` de una tabla de listado. Las columnas ordenables llevan un botón
 * (operable con teclado) y `aria-sort` en el `th`; las demás, solo el texto.
 * Los iconos son decorativos y heredan el color del botón o usan
 * `text-muted-foreground` sin opacidad (contraste ≥ 3:1).
 */
function SortableTableHeader<
  TData extends RowData,
  TTableMeta extends object = EmptyTableMeta,
>({ table }: SortableTableHeaderProps<TData, TTableMeta>) {
  return (
    <TableHeader>
      {table.getHeaderGroups().map((headerGroup) => (
        <TableRow key={headerGroup.id}>
          {headerGroup.headers.map((header) => {
            const canSort = header.column.getCanSort();
            const sorted = header.column.getIsSorted();

            return (
              <TableHead
                key={header.id}
                className={header.column.columnDef.meta?.headerClassName}
                aria-sort={canSort ? toAriaSort(sorted) : undefined}
              >
                {header.isPlaceholder ? null : canSort ? (
                  <button
                    type="button"
                    onClick={header.column.getToggleSortingHandler()}
                    className="-ml-1 inline-flex items-center gap-1.5 rounded-lg px-1 py-0.5 text-left font-medium transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    <table.FlexRender header={header} />
                    {sorted === "asc" ? (
                      <ArrowUp className="size-3.5" aria-hidden="true" />
                    ) : sorted === "desc" ? (
                      <ArrowDown className="size-3.5" aria-hidden="true" />
                    ) : (
                      <ArrowUpDown
                        className="size-3.5 text-muted-foreground"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                ) : (
                  <table.FlexRender header={header} />
                )}
              </TableHead>
            );
          })}
        </TableRow>
      ))}
    </TableHeader>
  );
}

export { SortableTableHeader, type SortableTableHeaderProps };
