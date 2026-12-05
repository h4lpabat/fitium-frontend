import type { RowData } from "@tanstack/react-table";
import { Search, type LucideIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

import type { EmptyTableMeta } from "@/shared/utils/table/list-features";
import { SortableTableHeader } from "@/shared/ui/molecules/sortable-table-header";
import { TableSearchInput } from "@/shared/ui/molecules/table-search-input";
import { TablePagination } from "@/shared/ui/organisms/table-pagination";
import { TableStatus } from "@/shared/ui/atoms/table-status";
import { formatResultCount } from "@/shared/utils/table/format-result-count";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/shared/ui/atoms/empty";
import { Spinner } from "@/shared/ui/atoms/spinner";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableRow,
} from "@/shared/ui/atoms/table";
import type { ListTableController } from "@/shared/hooks/use-list-table";
import { getPageItems } from "@/shared/utils/table/pagination";
import { cn } from "@/shared/utils/utils";

type ListDataTableEmpty = {
  title: ReactNode;
  description: ReactNode;
  /** Acción del estado vacío (p. ej. «Limpiar filtros»). */
  action?: ReactNode;
  /** Icono del estado vacío (por defecto la lupa). */
  icon?: LucideIcon;
};

type ListDataTableProps<
  TData extends RowData,
  TTableMeta extends object = EmptyTableMeta,
> = {
  /** Resultado de `useListTable`. */
  list: ListTableController<TData, TTableMeta>;
  title: ReactNode;
  description?: ReactNode;
  /** Props extra del `h2` (p. ej. `id` y `tabIndex={-1}` para moverle el foco). */
  headingProps?: Omit<ComponentProps<"h2">, "children">;
  /** `caption` solo para lectores de pantalla (categorías y planes). */
  caption?: string;
  /** Muestra la búsqueda controlada por `list` (omitir si la lista no busca). */
  search?: { label: string; placeholder: string };
  /** Controles extra de la cabecera, tras la búsqueda (selects, filtros). */
  actions?: ReactNode;
  /** Estado vacío ya calculado por la página (depende de búsqueda y filtros). */
  empty: ListDataTableEmpty;
  /**
   * Mensaje que anuncia la región de estado cuando no hay filas ni búsqueda.
   * Por defecto, `empty.title` si es texto.
   */
  statusEmptyMessage?: string;
  /** Recarga en curso: `aria-busy`, indicador visual y anuncio en pausa. */
  busy?: boolean;
  className?: string;
};

/**
 * Contenedor de tabla de listado (UI_RULES 7.5 y 8): cabecera interna con
 * título, subtítulo, búsqueda y acciones; tabla con cabecera ordenable; estado
 * vacío; y pie con rango y paginación.
 *
 * `TableStatus` es la ÚNICA región viva: anuncia el recuento y, con más de una
 * página, el rango visible; su `announceKey` combina búsqueda, filtros
 * externos y página. La paginación va con `announce={false}`.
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
  const { pageIndex: rawPageIndex, pageSize } = table.state.pagination;
  const filteredCount = table.getFilteredRowModel().rows.length;
  const pageCount = Math.max(1, table.getPageCount());
  const pageIndex = Math.min(rawPageIndex, pageCount - 1);
  const currentPage = pageIndex + 1;
  const rangeStart = filteredCount === 0 ? 0 : pageIndex * pageSize + 1;
  const rangeEnd = Math.min((pageIndex + 1) * pageSize, filteredCount);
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
  const { className: headingClassName, ...restHeadingProps } =
    headingProps ?? {};

  return (
    <section
      data-slot="data-table"
      aria-busy={busy}
      className={cn(
        "overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]",
        className,
      )}
    >
      <header className="flex flex-wrap items-start justify-between gap-4 p-5">
        <div className="space-y-1">
          <h2
            {...restHeadingProps}
            className={cn(
              "text-base font-medium tracking-tight",
              restHeadingProps.tabIndex !== undefined &&
                "rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              headingClassName,
            )}
          >
            {title}
          </h2>
          {description ? (
            <p className="text-sm text-muted-foreground">{description}</p>
          ) : null}
        </div>

        {search || actions || busy ? (
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            {busy ? (
              // Solo visual: el anuncio lo hace TableStatus (sin role="status").
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <Spinner className="size-3.5" aria-hidden="true" />
                Actualizando…
              </span>
            ) : null}
            {search ? (
              <TableSearchInput
                value={list.search}
                onChange={list.setSearch}
                label={search.label}
                placeholder={search.placeholder}
              />
            ) : null}
            {actions}
          </div>
        ) : null}
      </header>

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
        <div className="px-5 pb-5">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <EmptyIcon aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>{empty.title}</EmptyTitle>
              <EmptyDescription>{empty.description}</EmptyDescription>
            </EmptyHeader>
            {empty.action ? <EmptyContent>{empty.action}</EmptyContent> : null}
          </Empty>
        </div>
      ) : (
        <>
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
            // TableStatus ya anuncia recuento y rango: evita el doble anuncio.
            announce={false}
          />
        </>
      )}
    </section>
  );
}

export { ListDataTable, type ListDataTableEmpty, type ListDataTableProps };
