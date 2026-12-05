import * as React from "react"
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon, SearchIcon } from "lucide-react"

import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/shared/ui/atoms/empty"
import { Input } from "@/shared/ui/atoms/input"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/atoms/table"
import { TablePagination } from "@/shared/ui/organisms/table-pagination"
import { cn } from "@/shared/utils/utils"

type SortDirection = "asc" | "desc"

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
  initialSort?: { id: string; direction: SortDirection }
}

function getPageItems(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index + 1)
  }

  const items: Array<number | "ellipsis"> = [1]
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)

  if (start > 2) items.push("ellipsis")
  for (let page = start; page <= end; page += 1) items.push(page)
  if (end < total - 1) items.push("ellipsis")
  items.push(total)

  return items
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
  const [query, setQuery] = React.useState("")
  const [page, setPage] = React.useState(1)
  const [sort, setSort] = React.useState<{
    id: string
    direction: SortDirection
  } | null>(initialSort ?? null)

  const canSearch = Boolean(searchable && searchValue)

  const filtered = React.useMemo(() => {
    if (!canSearch || !query.trim() || !searchValue) return data

    const normalized = query.trim().toLocaleLowerCase("es")
    return data.filter((row) =>
      searchValue(row).toLocaleLowerCase("es").includes(normalized)
    )
  }, [canSearch, data, query, searchValue])

  const sorted = React.useMemo(() => {
    if (!sort) return filtered

    const column = columns.find((item) => item.id === sort.id)
    if (!column?.sortValue) return filtered

    const readValue = column.sortValue
    return [...filtered].sort((a, b) => {
      const valueA = readValue(a)
      const valueB = readValue(b)

      if (typeof valueA === "number" && typeof valueB === "number") {
        return sort.direction === "asc" ? valueA - valueB : valueB - valueA
      }

      return sort.direction === "asc"
        ? String(valueA).localeCompare(String(valueB), "es")
        : String(valueB).localeCompare(String(valueA), "es")
    })
  }, [columns, filtered, sort])

  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const startIndex = (currentPage - 1) * pageSize
  const pageRows = sorted.slice(startIndex, startIndex + pageSize)
  const rangeStart = sorted.length === 0 ? 0 : startIndex + 1
  const rangeEnd = Math.min(startIndex + pageSize, sorted.length)
  const pageItems = getPageItems(currentPage, pageCount)

  function handleSearch(value: string) {
    setQuery(value)
    setPage(1)
  }

  function toggleSort(column: DataTableColumn<T>) {
    if (!column.sortable || !column.sortValue) return

    setSort((previous) => {
      if (previous?.id !== column.id) {
        return { id: column.id, direction: "asc" }
      }

      return {
        id: column.id,
        direction: previous.direction === "asc" ? "desc" : "asc",
      }
    })
  }

  function goToPage(nextPage: number) {
    setPage(Math.min(Math.max(nextPage, 1), pageCount))
  }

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
        <div className="px-5 pb-5">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <SearchIcon />
              </EmptyMedia>
              <EmptyTitle>{emptyTitle}</EmptyTitle>
              <EmptyDescription>{emptyDescription}</EmptyDescription>
            </EmptyHeader>
            {emptyAction ? (
              <EmptyContent>{emptyAction}</EmptyContent>
            ) : null}
          </Empty>
        </div>
      ) : (
        <>
          <Table containerClassName="rounded-none bg-transparent shadow-none ring-0">
            {caption ? <TableCaption>{caption}</TableCaption> : null}
            <TableHeader>
              <TableRow>
                {columns.map((column) => {
                  const isSorted = sort?.id === column.id
                  const canSort = Boolean(column.sortable && column.sortValue)

                  return (
                    <TableHead
                      key={column.id}
                      className={column.headerClassName}
                      aria-sort={
                        canSort
                          ? isSorted
                            ? sort?.direction === "asc"
                              ? "ascending"
                              : "descending"
                            : "none"
                          : undefined
                      }
                    >
                      {canSort ? (
                        <button
                          type="button"
                          onClick={() => toggleSort(column)}
                          className="-ml-1 inline-flex items-center gap-1.5 rounded-lg px-1 py-0.5 text-left font-medium transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        >
                          {column.header}
                          {isSorted ? (
                            sort?.direction === "asc" ? (
                              <ArrowUpIcon className="size-3.5" />
                            ) : (
                              <ArrowDownIcon className="size-3.5" />
                            )
                          ) : (
                            <ArrowUpDownIcon className="size-3.5 text-muted-foreground/70" />
                          )}
                        </button>
                      ) : (
                        column.header
                      )}
                    </TableHead>
                  )
                })}
              </TableRow>
            </TableHeader>
            <TableBody>
              {pageRows.map((row) => (
                <TableRow key={getRowId(row)}>
                  {columns.map((column) => (
                    <TableCell key={column.id} className={column.className}>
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
            total={sorted.length}
            onPageChange={goToPage}
          />
        </>
      )}
    </section>
  )
}

export { DataTable, type DataTableColumn, type DataTableProps }
