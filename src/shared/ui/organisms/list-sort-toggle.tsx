import type { ReactTable, RowData } from "@tanstack/react-table";
import { ArrowDownAZ, ArrowDownZA } from "lucide-react";

import { Button } from "@/shared/ui/atoms/button";
import type { EmptyTableMeta, ListFeatures } from "@/shared/utils/table/list-features";

type ListSortToggleProps<
  TData extends RowData,
  TTableMeta extends object = EmptyTableMeta,
> = {
  table: ReactTable<ListFeatures<TTableMeta>, TData>;
  /** The one column (a name) it sorts by, however many the list has. */
  columnId: string;
};

/** Reverses the alphabetical order in one press; for lists without header row. */
function ListSortToggle<
  TData extends RowData,
  TTableMeta extends object = EmptyTableMeta,
>({ table, columnId }: ListSortToggleProps<TData, TTableMeta>) {
  const sortDirection = table.getColumn(columnId)?.getIsSorted();
  const orderLabel = sortDirection === "desc" ? "Z–A" : "A–Z";
  const OrderIcon = sortDirection === "desc" ? ArrowDownZA : ArrowDownAZ;

  // A new order is read from its beginning, not from the page left open.
  function handleSortButtonClick() {
    table.getColumn(columnId)?.toggleSorting(sortDirection === "asc");
    table.setPageIndex(0);
  }

  return (
    <Button
      variant="outline"
      aria-label={`${orderLabel}, cambiar el orden`}
      disabled={table.getCoreRowModel().rows.length <= 1}
      onClick={handleSortButtonClick}
      className="px-3 lg:hidden"
    >
      <OrderIcon aria-hidden="true" />
      {orderLabel}
    </Button>
  );
}

export { ListSortToggle, type ListSortToggleProps };
