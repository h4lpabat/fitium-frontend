import type { ReactTable, RowData } from "@tanstack/react-table";

import { TableBody, TableCell, TableRow } from "@/shared/ui/atoms/table";
import { getColumnCardLabel } from "@/shared/utils/table/column-card-label";
import type { EmptyTableMeta, ListFeatures } from "@/shared/utils/table/list-features";
import { cn } from "@/shared/utils/utils";

/** `cards`: a card per row below `lg`. `rows`: dense rows split by a line. */
type ListRowLayout = "cards" | "rows";

/** Overrides of the card styles of `Table` for the `rows` layout. */
const denseClassNames = {
  body: "max-lg:block max-lg:p-0",
  row: "group/row border-b border-border/60 lg:h-12 max-lg:grid-cols-[minmax(0,1fr)_auto_auto] max-lg:items-center max-lg:gap-x-2 max-lg:gap-y-0 max-lg:rounded-none max-lg:bg-transparent max-lg:py-2 max-lg:pr-2 max-lg:pl-4 max-lg:ring-0 max-lg:active:bg-muted/60",
  cell: "lg:py-1.5",
  highlight: "max-lg:self-start max-lg:pt-0.5",
  actions: "max-lg:order-3 max-lg:col-span-1 max-lg:mb-0",
};

type ListTableBodyProps<
  TData extends RowData,
  TTableMeta extends object = EmptyTableMeta,
> = {
  table: ReactTable<ListFeatures<TTableMeta>, TData>;
  rowLayout: ListRowLayout;
};

/** Rows of the current page of a list. */
function ListTableBody<
  TData extends RowData,
  TTableMeta extends object = EmptyTableMeta,
>({ table, rowLayout }: ListTableBodyProps<TData, TTableMeta>) {
  const isDense = rowLayout === "rows";

  return (
    <TableBody className={cn(isDense && denseClassNames.body)}>
      {table.getRowModel().rows.map((row) => (
        <TableRow key={row.id} className={cn(isDense && denseClassNames.row)}>
          {row.getAllCells().map((cell) => {
            const columnMeta = cell.column.columnDef.meta;

            return (
              <TableCell
                key={cell.id}
                className={cn(
                  isDense && denseClassNames.cell,
                  isDense && columnMeta?.cardSlot === "highlight" && denseClassNames.highlight,
                  isDense && columnMeta?.cardSlot === "actions" && denseClassNames.actions,
                  columnMeta?.className,
                )}
                cardSlot={columnMeta?.cardSlot}
                cardLabel={getColumnCardLabel(cell.column.columnDef)}
              >
                <table.FlexRender cell={cell} />
              </TableCell>
            );
          })}
        </TableRow>
      ))}
    </TableBody>
  );
}

export { ListTableBody, type ListRowLayout };
