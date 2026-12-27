import type { ReactTable, RowData } from "@tanstack/react-table";
import { ArrowDownAZ, ArrowDownZA, ArrowUpDown } from "lucide-react";

import { Button } from "@/shared/ui/atoms/button";
import type { EmptyTableMeta, ListFeatures } from "@/shared/utils/table/list-features";

const ALPHABETICAL_LABELS = { ascending: "A–Z", descending: "Z–A" };

type ListSortToggleProps<
  TData extends RowData,
  TTableMeta extends object = EmptyTableMeta,
> = {
  table: ReactTable<ListFeatures<TTableMeta>, TData>;
  /** The one column it sorts by, however many the list has. */
  columnId: string;
  /** Name of each order when the column is not alphabetical, e.g. a date. */
  labels?: { ascending: string; descending: string };
};

/** Reverses the order of the list in one press; for lists without header row. */
function ListSortToggle<
  TData extends RowData,
  TTableMeta extends object = EmptyTableMeta,
>({ table, columnId, labels }: ListSortToggleProps<TData, TTableMeta>) {
  const sortDirection = table.getColumn(columnId)?.getIsSorted();
  const isDescending = sortDirection === "desc";
  // On desktop the list may have been sorted by the header of another column.
  const isSortedByColumn = Boolean(sortDirection);
  const { ascending, descending } = labels ?? ALPHABETICAL_LABELS;
  const currentOrderLabel = isDescending ? descending : ascending;
  const orderLabel = isSortedByColumn ? currentOrderLabel : "Ordenar";
  const alphabeticalIcon = isDescending ? ArrowDownZA : ArrowDownAZ;
  const OrderIcon = labels || !isSortedByColumn ? ArrowUpDown : alphabeticalIcon;

  // A new order is read from its beginning, not from the page left open.
  function handleSortButtonClick() {
    const isInitiallyDescending = Boolean(
      table.initialState.sorting?.find(({ id }) => id === columnId)?.desc,
    );
    table
      .getColumn(columnId)
      ?.toggleSorting(isSortedByColumn ? !isDescending : isInitiallyDescending);
    table.setPageIndex(0);
  }

  return (
    <Button
      variant="outline"
      aria-label={
        isSortedByColumn ? `${orderLabel}, cambiar el orden` : orderLabel
      }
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
