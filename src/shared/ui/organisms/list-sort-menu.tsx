import type { ReactTable, RowData } from "@tanstack/react-table";
import { ArrowUpDown } from "lucide-react";

import { Button } from "@/shared/ui/atoms/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/shared/ui/organisms/dropdown-menu";
import { getColumnCardLabel } from "@/shared/utils/table/column-card-label";
import type { EmptyTableMeta, ListFeatures } from "@/shared/utils/table/list-features";

type ListSortMenuProps<
  TData extends RowData,
  TTableMeta extends object = EmptyTableMeta,
> = {
  table: ReactTable<ListFeatures<TTableMeta>, TData>;
};

/** Sorting in one icon button, for compact lists without a header row. */
function ListSortMenu<
  TData extends RowData,
  TTableMeta extends object = EmptyTableMeta,
>({ table }: ListSortMenuProps<TData, TTableMeta>) {
  const sortableColumns = table
    .getAllLeafColumns()
    .filter((column) => column.getCanSort());
  const sortedColumn = sortableColumns.find((column) => column.getIsSorted());

  if (sortableColumns.length === 0) return null;

  // A new order is read from its beginning, not from the page left open.
  const handleOrderChange = (order: string) => {
    const [direction, ...columnIdParts] = order.split(":");
    table.getColumn(columnIdParts.join(":"))?.toggleSorting(direction === "desc");
    table.setPageIndex(0);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          aria-label="Ordenar"
          disabled={table.getCoreRowModel().rows.length <= 1}
          className="lg:hidden"
        >
          <ArrowUpDown aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup
          value={sortedColumn ? `${sortedColumn.getIsSorted()}:${sortedColumn.id}` : ""}
          onValueChange={handleOrderChange}
        >
          {sortableColumns.flatMap((column) => {
            const label = getColumnCardLabel(column.columnDef) ?? column.id;

            return [
              <DropdownMenuRadioItem key={`asc:${column.id}`} value={`asc:${column.id}`}>
                {label}, ascendente
              </DropdownMenuRadioItem>,
              <DropdownMenuRadioItem key={`desc:${column.id}`} value={`desc:${column.id}`}>
                {label}, descendente
              </DropdownMenuRadioItem>,
            ];
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export { ListSortMenu, type ListSortMenuProps };
