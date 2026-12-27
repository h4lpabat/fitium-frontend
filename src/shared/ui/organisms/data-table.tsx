import * as React from "react"
import { SearchIcon } from "lucide-react"

import { Input } from "@/shared/ui/atoms/input"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHeader,
  TableRow,
} from "@/shared/ui/atoms/table"
import { DataTableHeadCell } from "@/shared/ui/molecules/data-table-head-cell"
import { TableEmptyState } from "@/shared/ui/molecules/table-empty-state"
import { TablePagination } from "@/shared/ui/organisms/table-pagination"
import {
  useDataTableRows,
  type DataTableSortDirection,
} from "@/shared/hooks/use-data-table-rows"
import { cn } from "@/shared/utils/utils"

type DataTableColumn<T> = {
  id: string
  header: React.ReactNode
  cell: (row: T) => React.ReactNode
  className?: string
  headerClassName?: string
  sortable?: boolean
  sortValue?: (row: T) => string | number
}

type DataTableProps<T> = {
  data: T[]
  columns: DataTableColumn<T>[]
  getRowId: (row: T) => string
  title?: string
  description?: string
  searchable?: boolean
  searchValue?: (row: T) => string
  searchPlaceholder?: string
  toolbar?: React.ReactNode
  pageSize?: number
  emptyTitle?: string
  emptyDescription?: string
  emptyAction?: React.ReactNode
  caption?: string
  className?: string
  initialSort?: { id: string; direction: DataTableSortDirection }
}

function DataTable<T>({
  data,
  columns,
  getRowId,
  title,
  description,
  searchable = false,
  searchValue,
  searchPlaceholder = "Buscar…",
  toolbar,
  pageSize = 10,
  emptyTitle = "Sin resultados",
  emptyDescription = "No hay datos que coincidan con los filtros actuales.",
  emptyAction,
  caption,
  className,
  initialSort,
}: DataTableProps<T>) {
  const {
    query,
    canSearch,
    sort,
    pageRows,
    currentPage,
    pageCount,
    rangeStart,
    rangeEnd,
    totalCount,
    pageItems,
    handleSearch,
    toggleSort,
    goToPage,
  } = useDataTableRows({
    rows: data,
    columns,
    searchable,
    searchValue,
    pageSize,
    initialSort,
  })

  return (
    <section
      data-slot="data-table"
      className={cn(
        "overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]",
        className
      )}
    >
      <header className="flex flex-wrap items-start justify-between gap-4 p-5">
        <div className="space-y-1">
          {title ? (
            <h2 className="text-base font-medium tracking-tight">{title}</h2>
          ) : null}
          {description ? (
            <p className="text-sm text-muted-foreground">{description}</p>
          ) : null}
        </div>

        {canSearch || toolbar ? (
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            {canSearch ? (
              <div className="relative w-full sm:w-56">
                <SearchIcon className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={query}
                  onChange={(event) => handleSearch(event.target.value)}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  className="pl-9"
                />
              </div>
            ) : null}
            {toolbar}
          </div>
        ) : null}
      </header>

      {pageRows.length === 0 ? (
        <TableEmptyState
          icon={<SearchIcon />}
          title={emptyTitle}
          description={emptyDescription}
          action={emptyAction}
        />
      ) : (
        <>
          <Table containerClassName="rounded-none bg-transparent shadow-none ring-0">
            {caption ? <TableCaption>{caption}</TableCaption> : null}
            <TableHeader>
              <TableRow>
                {columns.map((column) => (
                  <DataTableHeadCell
                    key={column.id}
                    header={column.header}
                    className={column.headerClassName}
                    canSort={Boolean(column.sortable && column.sortValue)}
                    sortDirection={
                      sort?.id === column.id ? sort.direction : null
                    }
                    onSort={() => toggleSort(column)}
                  />
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {pageRows.map((row) => (
                <TableRow key={getRowId(row)}>
                  {columns.map((column, columnIndex) => (
                    <TableCell
                      key={column.id}
                      className={column.className}
                      cardSlot={columnIndex === 0 ? "title" : "detail"}
                      cardLabel={
                        typeof column.header === "string"
                          ? column.header
                          : undefined
                      }
                    >
                      {column.cell(row)}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <TablePagination
            currentPage={currentPage}
            pageCount={pageCount}
            pageItems={pageItems}
            rangeStart={rangeStart}
            rangeEnd={rangeEnd}
            total={totalCount}
            onPageChange={goToPage}
          />
        </>
      )}
    </section>
  )
}

export { DataTable, type DataTableColumn, type DataTableProps }
