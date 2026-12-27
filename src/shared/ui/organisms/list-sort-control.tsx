import type { ReactTable, RowData } from "@tanstack/react-table";
import { ArrowDownWideNarrow, ArrowUpNarrowWide } from "lucide-react";
import { useId } from "react";

import { Button } from "@/shared/ui/atoms/button";
import { Label } from "@/shared/ui/atoms/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/molecules/select";
import { getColumnCardLabel } from "@/shared/utils/table/column-card-label";
import type { EmptyTableMeta, ListFeatures } from "@/shared/utils/table/list-features";

type ListSortControlProps<
  TData extends RowData,
  TTableMeta extends object = EmptyTableMeta,
> = {
  table: ReactTable<ListFeatures<TTableMeta>, TData>;
};

/**
 * Sorting for narrow screens, where the list is shown as cards and there is no
 * header row to press.
 */
function ListSortControl<
  TData extends RowData,
  TTableMeta extends object = EmptyTableMeta,
>({ table }: ListSortControlProps<TData, TTableMeta>) {
  const selectId = useId();
  const sortableColumns = table
    .getAllLeafColumns()
    .filter((column) => column.getCanSort());
  const sortedColumn = sortableColumns.find((column) => column.getIsSorted());
  const isDescending = sortedColumn?.getIsSorted() === "desc";

  if (sortableColumns.length === 0) return null;

  // A new order is read from its beginning, not from the page left open.
  const handleColumnChange = (columnId: string) => {
    table.getColumn(columnId)?.toggleSorting(false);
    table.setPageIndex(0);
  };
  const handleDirectionButtonClick = () => {
    sortedColumn?.toggleSorting(!isDescending);
    table.setPageIndex(0);
  };

  return (
    <div className="flex items-center gap-2 px-4 lg:hidden">
      <Label htmlFor={selectId} className="shrink-0 text-muted-foreground">
        Ordenar por
      </Label>
      <Select value={sortedColumn?.id ?? ""} onValueChange={handleColumnChange}>
        <SelectTrigger id={selectId} className="min-w-0 flex-1 sm:max-w-56">
          <SelectValue placeholder="Elegir…" />
        </SelectTrigger>
        <SelectContent>
          {sortableColumns.map((column) => (
            <SelectItem key={column.id} value={column.id}>
              {getColumnCardLabel(column.columnDef) ?? column.id}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button
        variant="outline"
        size="icon"
        disabled={!sortedColumn}
        onClick={handleDirectionButtonClick}
        aria-label={
          isDescending
            ? "Cambiar a orden ascendente"
            : "Cambiar a orden descendente"
        }
      >
        {isDescending ? <ArrowDownWideNarrow /> : <ArrowUpNarrowWide />}
      </Button>
    </div>
  );
}

export { ListSortControl, type ListSortControlProps };
