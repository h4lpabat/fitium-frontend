import type { RowData } from "@tanstack/react-table";
import { Search, type LucideIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

import type { EmptyTableMeta } from "@/shared/utils/table/list-features";
import { SortableTableHeader } from "@/shared/ui/molecules/sortable-table-header";
import { ListDataTableHeader } from "@/shared/ui/organisms/list-data-table-header";
import { ListSortControl } from "@/shared/ui/organisms/list-sort-control";
import { TablePagination } from "@/shared/ui/organisms/table-pagination";
import { TableStatus } from "@/shared/ui/atoms/table-status";
import { formatResultCount } from "@/shared/utils/table/format-result-count";
import { TableEmptyState } from "@/shared/ui/molecules/table-empty-state";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableRow,
} from "@/shared/ui/atoms/table";
import type { ListTableController } from "@/shared/hooks/use-list-table";
import { getColumnCardLabel } from "@/shared/utils/table/column-card-label";
import { getPageRange } from "@/shared/utils/table/page-range";
import { getPageItems } from "@/shared/utils/table/pagination";
import { cn } from "@/shared/utils/utils";

type ListDataTableEmpty = {
  title: ReactNode;
  description: ReactNode;
  /** Empty-state action (e.g. «Limpiar filtros»). */
  action?: ReactNode;
  /** Empty-state icon (the magnifier by default). */
  icon?: LucideIcon;
};

type ListDataTableProps<
  TData extends RowData,
  TTableMeta extends object = EmptyTableMeta,
> = {
  /** Result of `useListTable`. */
  list: ListTableController<TData, TTableMeta>;
  title: ReactNode;
  description?: ReactNode;
  /** Extra `h2` props (e.g. `id` and `tabIndex={-1}` to move focus to it). */
  headingProps?: Omit<ComponentProps<"h2">, "children">;
  /** Screen-reader-only `caption` (categories and plans). */
  caption?: string;
  /** Shows the search controlled by `list` (omit if the list does not search). */
  search?: { label: string; placeholder: string };
  /** Extra header controls, after the search (selects, filters). */
  actions?: ReactNode;
  /** Empty state already computed by the page (depends on search and filters). */
  empty: ListDataTableEmpty;
  /**
   * Message the status region announces when there are no rows and no search.
   * Defaults to `empty.title` when it is text.
   */
  statusEmptyMessage?: string;
  /** Reload in progress: `aria-busy`, visual indicator and paused announcement. */
  busy?: boolean;
  className?: string;
};

/**
 * List table container (UI_RULES 7.5 and 8): inner header with title,
 * subtitle, search and actions; table with a sortable header; empty state;
 * and a footer with range and pagination. Below `lg` the rows become cards.
 *
 * `TableStatus` is the ONLY live region: it announces the count and, with
 * more than one page, the visible range; its `announceKey` combines search,
 * external filters and page. The pagination uses `announce={false}`.
 */
function ListDataTable<
  TData extends RowData,
  TTableMeta extends object = EmptyTableMeta,
>({
  list,
  title,
  description,
  headingProps,
  caption,
  search,
  actions,
  empty,
  statusEmptyMessage,
  busy = false,
  className,
}: ListDataTableProps<TData, TTableMeta>) {
  const { table } = list;
  const { pageIndex: requestedPageIndex, pageSize } = table.state.pagination;
  const filteredCount = table.getFilteredRowModel().rows.length;
  const { pageIndex, currentPage, pageCount, rangeStart, rangeEnd } =
    getPageRange({
      requestedPageIndex,
      pageSize,
      totalCount: filteredCount,
      pageCount: table.getPageCount(),
    });
  const pageRows = table.getRowModel().rows;

  const announceKey = JSON.stringify([
    list.search.trim(),
    list.filterKey ?? null,
    pageIndex,
  ]);
  const formatStatus = (count: number) =>
    pageCount > 1
      ? `Mostrando ${rangeStart}–${rangeEnd} de ${formatResultCount(count)}`
      : formatResultCount(count);

  const EmptyIcon = empty.icon ?? Search;

  return (
    <section
      data-slot="data-table"
      aria-busy={busy}
      className={cn(
        "overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]",
        className,
      )}
    >
      <ListDataTableHeader
        title={title}
        description={description}
        headingProps={headingProps}
        search={search}
        searchValue={list.search}
        onSearchChange={list.setSearch}
        actions={actions}
        busy={busy}
      />

      <TableStatus
        count={filteredCount}
        query={list.search}
        emptyMessage={
          statusEmptyMessage ??
          (typeof empty.title === "string" ? empty.title : undefined)
        }
        busy={busy}
        announceKey={announceKey}
        formatCount={formatStatus}
      />

      {pageRows.length === 0 ? (
        <TableEmptyState
          icon={<EmptyIcon aria-hidden="true" />}
          title={empty.title}
          description={empty.description}
          action={empty.action}
        />
      ) : (
        <>
          {filteredCount > 1 ? <ListSortControl table={table} /> : null}
          <Table containerClassName="rounded-none bg-transparent shadow-none ring-0">
            {caption ? (
              <TableCaption className="sr-only">{caption}</TableCaption>
            ) : null}
            <SortableTableHeader table={table} />
            <TableBody>
              {pageRows.map((row) => (
                <TableRow key={row.id}>
                  {row.getAllCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={cell.column.columnDef.meta?.className}
                      cardSlot={cell.column.columnDef.meta?.cardSlot}
                      cardLabel={getColumnCardLabel(cell.column.columnDef)}
                    >
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <TablePagination
            currentPage={currentPage}
            pageCount={pageCount}
            pageItems={getPageItems(currentPage, pageCount)}
            rangeStart={rangeStart}
            rangeEnd={rangeEnd}
            total={filteredCount}
            onPageChange={(page) =>
              table.setPageIndex(Math.min(Math.max(page - 1, 0), pageCount - 1))
            }
            // TableStatus already announces count and range: avoids a double announcement.
            announce={false}
          />
        </>
      )}
    </section>
  );
}

export { ListDataTable, type ListDataTableEmpty, type ListDataTableProps };
