import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon } from "lucide-react";
import type { ReactNode } from "react";

import { TableHead } from "@/shared/ui/atoms/table";

type DataTableHeadCellProps = {
  header: ReactNode;
  className?: string;
  /** Whether the column can be sorted (shows the sort button). */
  canSort: boolean;
  /** Direction when this column is the sorted one; `null` otherwise. */
  sortDirection: "asc" | "desc" | null;
  onSort: () => void;
};

function getAriaSort(
  canSort: boolean,
  sortDirection: DataTableHeadCellProps["sortDirection"],
) {
  if (!canSort) return undefined;
  if (sortDirection === null) return "none";
  return sortDirection === "asc" ? "ascending" : "descending";
}

/** Header cell of `DataTable`, with an optional sort toggle button. */
function DataTableHeadCell({
  header,
  className,
  canSort,
  sortDirection,
  onSort,
}: DataTableHeadCellProps) {
  return (
    <TableHead className={className} aria-sort={getAriaSort(canSort, sortDirection)}>
      {canSort ? (
        <button
          type="button"
          onClick={onSort}
          className="-ml-1 inline-flex items-center gap-1.5 rounded-lg px-1 py-0.5 text-left font-medium transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {header}
          {sortDirection === null ? (
            <ArrowUpDownIcon className="size-3.5 text-muted-foreground/70" />
          ) : sortDirection === "asc" ? (
            <ArrowUpIcon className="size-3.5" />
          ) : (
            <ArrowDownIcon className="size-3.5" />
          )}
        </button>
      ) : (
        header
      )}
    </TableHead>
  );
}

export { DataTableHeadCell, type DataTableHeadCellProps };
