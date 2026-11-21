import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useTable } from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowLeft,
  ArrowLeftRight,
  ArrowUp,
  ArrowUpDown,
  RotateCcw,
  Search,
} from "lucide-react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { Link } from "react-router-dom";

import {
  getInventoryErrorMessage,
  getInventoryMovements,
} from "@/api/inventory.api";
import { getProducts } from "@/api/product.api";
import { inventoryMovementColumns } from "@/columns/inventory-movement.columns";
import { inventoryMovementFeatures } from "@/columns/inventory-movement.features";
import { PageHeader } from "@/components/page-header";
import { RetryButton } from "@/components/retry-button";
import { StatCard } from "@/components/stat-card";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/state-view";
import { TablePagination } from "@/components/table-pagination";
import { TableStatus } from "@/components/table-status";
import {
  Button,
  DatePicker,
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { formatQuantity, toCalendarDate } from "@/lib/inventory";
import { cn } from "@/lib/utils";
import {
  INVENTORY_MOVEMENTS_QUERY_KEY,
  type InventoryMovementFilters as InventoryMovementFiltersState,
  type InventoryMovementRow,
  type InventoryMovementType,
} from "@/types/inventory.type";
import {
  PRODUCTS_QUERY_KEY,
  type ProductWithCategoryRow,
} from "@/types/product.type";

type TypeFilter = InventoryMovementType | "all";

const FILTERS_TITLE_ID = "inventory-filters-title";
const MOVEMENTS_TITLE_ID = "inventory-movements-title";

/** Encabezados que reciben foco por programa: anillo visible solo con teclado. */
const focusableHeadingClassName =
  "rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

const typeFilterOptions: Array<{ value: TypeFilter; label: string }> = [
  { value: "all", label: "Todos" },
  { value: "IN", label: "Entradas" },
  { value: "SALE", label: "Ventas" },
  { value: "ADJUSTMENT", label: "Ajustes" },
  { value: "CANCELLATION", label: "Cancelaciones" },
];

function getPageItems(
  currentPage: number,
  totalPages: number,
): Array<number | "ellipsis"> {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  if (currentPage <= 3) {
    return [1, 2, 3, 4, "ellipsis", totalPages];
  }

  if (currentPage >= totalPages - 2) {
    return [
      1,
      "ellipsis",
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }

  return [
    1,
    "ellipsis",
    currentPage - 1,
    currentPage,
    currentPage + 1,
    "ellipsis",
    totalPages,
  ];
}

function InventoryMovementFilters({
  products,
  isLoadingProducts,
  productFilter,
  onProductFilterChange,
  typeFilter,
  onTypeFilterChange,
  startDate,
  onStartDateChange,
  endDate,
  onEndDateChange,
  hasFilters,
  onClearFilters,
  headingRef,
}: {
  products: ProductWithCategoryRow[];
  isLoadingProducts: boolean;
  productFilter: string;
  onProductFilterChange: (value: string) => void;
  typeFilter: TypeFilter;
  onTypeFilterChange: (value: TypeFilter) => void;
  startDate?: Date;
  onStartDateChange: (date: Date | undefined) => void;
  endDate?: Date;
  onEndDateChange: (date: Date | undefined) => void;
  hasFilters: boolean;
  onClearFilters: () => void;
  /** Destino del foco tras «Limpiar filtros» (el botón se desmonta). */
  headingRef: RefObject<HTMLHeadingElement | null>;
}) {
  return (
    <section
      aria-labelledby={FILTERS_TITLE_ID}
      className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h2
            ref={headingRef}
            id={FILTERS_TITLE_ID}
            tabIndex={-1}
            className={cn(
              "text-base font-medium tracking-tight",
              focusableHeadingClassName,
            )}
          >
            Filtros
          </h2>
          <p className="text-sm text-muted-foreground">
            Acota los movimientos por producto, tipo o rango de fechas.
          </p>
        </div>

        {hasFilters ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClearFilters}
            className="text-muted-foreground"
          >
            <RotateCcw aria-hidden="true" />
            Limpiar filtros
          </Button>
        ) : null}
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-12">
        <div className="space-y-2 lg:col-span-3">
          <Label htmlFor="inventory-product-filter">Producto</Label>
          <Select
            value={productFilter}
            onValueChange={onProductFilterChange}
            disabled={isLoadingProducts || products.length === 0}
          >
            <SelectTrigger
              id="inventory-product-filter"
              className="w-full"
              aria-label="Filtrar por producto"
            >
              <SelectValue placeholder="Todos los productos" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los productos</SelectItem>
              {products.map((product) => (
                <SelectItem key={product.id} value={product.id}>
                  {product.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2 lg:col-span-5">
          <span
            id="inventory-type-filter-label"
            className="block text-sm font-medium"
          >
            Tipo de movimiento
          </span>
          <div
            role="group"
            aria-labelledby="inventory-type-filter-label"
            className="flex flex-wrap items-center gap-1 rounded-2xl bg-muted/50 p-1"
          >
            {typeFilterOptions.map((option) => {
              const isActive = typeFilter === option.value;

              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onTypeFilterChange(option.value)}
                  className={cn(
                    "inline-flex h-8 items-center justify-center rounded-full px-3 text-sm font-medium whitespace-nowrap transition-colors duration-200 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 lg:col-span-2">
          <Label id="inventory-start-date-label" htmlFor="inventory-start-date">
            Desde
          </Label>
          <DatePicker
            id="inventory-start-date"
            aria-labelledby="inventory-start-date-label"
            value={startDate}
            onChange={onStartDateChange}
            placeholder="Sin límite"
            toDate={endDate}
            className="w-full"
          />
        </div>

        <div className="space-y-2 lg:col-span-2">
          <Label id="inventory-end-date-label" htmlFor="inventory-end-date">
            Hasta
          </Label>
          <DatePicker
            id="inventory-end-date"
            aria-labelledby="inventory-end-date-label"
            value={endDate}
            onChange={onEndDateChange}
            placeholder="Sin límite"
            fromDate={startDate}
            className="w-full"
          />
        </div>
      </div>
    </section>
  );
}

function InventoryMovementStats({
  rows,
  hasFilters,
}: {
  rows: InventoryMovementRow[];
  hasFilters: boolean;
}) {
  const totals = useMemo(() => {
    let inbound = 0;
    let outbound = 0;

    for (const row of rows) {
      if (row.quantity > 0) {
        inbound += row.quantity;
      } else if (row.quantity < 0) {
        outbound += Math.abs(row.quantity);
      }
    }

    return { inbound, outbound };
  }, [rows]);

  return (
    <section className="grid gap-4 sm:grid-cols-3">
      <StatCard
        label="Movimientos"
        value={formatQuantity(rows.length)}
        hint={
          hasFilters
            ? "Con los filtros seleccionados"
            : "Registrados en total"
        }
        icon={ArrowLeftRight}
      />
      <StatCard
        label="Unidades ingresadas"
        value={
          totals.inbound > 0 ? `+${formatQuantity(totals.inbound)}` : "0"
        }
        hint="Entradas, cancelaciones y ajustes positivos"
        icon={ArrowDown}
      />
      <StatCard
        label="Unidades descontadas"
        value={formatQuantity(totals.outbound)}
        hint="Ventas y ajustes negativos"
        icon={ArrowUp}
      />
    </section>
  );
}

function InventoryMovementsTable({
  rows,
  isFetching,
  filterSignature,
  hasFilters,
  onClearFilters,
}: {
  rows: InventoryMovementRow[];
  isFetching: boolean;
  filterSignature: string;
  hasFilters: boolean;
  onClearFilters: () => void;
}) {
  const table = useTable({
    features: inventoryMovementFeatures,
    columns: inventoryMovementColumns,
    data: rows,
    getRowId: (row) => row.id,
    autoResetPageIndex: false,
    initialState: {
      sorting: [{ id: "createdAt", desc: true }],
      pagination: { pageIndex: 0, pageSize: 10 },
    },
    enableSortingRemoval: false,
    sortDescFirst: false,
  });

  const tableRef = useRef(table);

  useEffect(() => {
    tableRef.current = table;
  }, [table]);

  useEffect(() => {
    tableRef.current.setPageIndex(0);
  }, [filterSignature]);

  const pagination = table.state.pagination;
  const pageCount = Math.max(1, table.getPageCount());
  const pageIndex = Math.min(pagination.pageIndex, pageCount - 1);
  const pageSize = pagination.pageSize;
  const currentPage = pageIndex + 1;
  const filteredCount = table.getFilteredRowModel().rows.length;
  const pageRows = table.getRowModel().rows;
  const rangeStart = filteredCount === 0 ? 0 : pageIndex * pageSize + 1;
  const rangeEnd = Math.min((pageIndex + 1) * pageSize, filteredCount);
  const pageItems = getPageItems(currentPage, pageCount);

  function goToPage(nextPage: number) {
    table.setPageIndex(Math.min(Math.max(nextPage, 0), pageCount - 1));
  }

  const emptyTitle = hasFilters
    ? "Sin movimientos con estos filtros"
    : "Sin movimientos";
  const emptyDescription = hasFilters
    ? "No hay movimientos que coincidan con los filtros seleccionados."
    : "No hay movimientos para mostrar.";

  return (
    <section
      data-slot="data-table"
      aria-busy={isFetching}
      className="overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]"
    >
      <header className="flex flex-wrap items-start justify-between gap-4 p-5">
        <div className="space-y-1">
          <h2
            id={MOVEMENTS_TITLE_ID}
            tabIndex={-1}
            className={cn(
              "text-base font-medium tracking-tight",
              focusableHeadingClassName,
            )}
          >
            Movimientos registrados
          </h2>
          <p className="text-sm text-muted-foreground">
            Consulta el efecto de cada movimiento sobre el stock.
          </p>
        </div>

        {isFetching ? (
          <span
            role="status"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"
          >
            <Spinner className="size-3.5" aria-hidden="true" />
            Actualizando…
          </span>
        ) : null}
      </header>

      <TableStatus
        count={filteredCount}
        emptyMessage={emptyTitle}
        busy={isFetching}
        announceKey={filterSignature}
      />

      {pageRows.length === 0 ? (
        <div className="px-5 pb-5">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Search aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>{emptyTitle}</EmptyTitle>
              <EmptyDescription>{emptyDescription}</EmptyDescription>
            </EmptyHeader>
            {hasFilters ? (
              <EmptyContent>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onClearFilters}
                >
                  <RotateCcw aria-hidden="true" />
                  Limpiar filtros
                </Button>
              </EmptyContent>
            ) : null}
          </Empty>
        </div>
      ) : (
        <>
          <Table containerClassName="rounded-none bg-transparent shadow-none ring-0">
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => {
                    const canSort = header.column.getCanSort();
                    const sorted = header.column.getIsSorted();

                    return (
                      <TableHead
                        key={header.id}
                        className={
                          header.column.columnDef.meta?.headerClassName
                        }
                        aria-sort={
                          canSort
                            ? sorted === "asc"
                              ? "ascending"
                              : sorted === "desc"
                                ? "descending"
                                : "none"
                            : undefined
                        }
                      >
                        {header.isPlaceholder ? null : canSort ? (
                          <button
                            type="button"
                            onClick={header.column.getToggleSortingHandler()}
                            className="-ml-1 inline-flex items-center gap-1.5 rounded-lg px-1 py-0.5 text-left font-medium transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                          >
                            <table.FlexRender header={header} />
                            {sorted === "asc" ? (
                              <ArrowUp
                                className="size-3.5"
                                aria-hidden="true"
                              />
                            ) : sorted === "desc" ? (
                              <ArrowDown
                                className="size-3.5"
                                aria-hidden="true"
                              />
                            ) : (
                              <ArrowUpDown
                                className="size-3.5 text-muted-foreground/70"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        ) : (
                          <table.FlexRender header={header} />
                        )}
                      </TableHead>
                    );
                  })}
                </TableRow>
              ))}
            </TableHeader>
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
            pageItems={pageItems}
            rangeStart={rangeStart}
            rangeEnd={rangeEnd}
            total={filteredCount}
            onPageChange={(page) => goToPage(page - 1)}
            // TableStatus ya anuncia el recuento: evita el doble anuncio.
            announce={false}
          />
        </>
      )}
    </section>
  );
}

function InventoryMovements() {
  const [productFilter, setProductFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);

  const filters = useMemo<InventoryMovementFiltersState>(
    () => ({
      productId: productFilter === "all" ? undefined : productFilter,
      type: typeFilter === "all" ? undefined : typeFilter,
      startDate: startDate ? toCalendarDate(startDate) : undefined,
      endDate: endDate ? toCalendarDate(endDate) : undefined,
    }),
    [productFilter, typeFilter, startDate, endDate],
  );

  const filterSignature = [
    filters.productId ?? "",
    filters.type ?? "",
    filters.startDate ?? "",
    filters.endDate ?? "",
  ].join("|");

  const hasFilters =
    productFilter !== "all" ||
    typeFilter !== "all" ||
    startDate !== undefined ||
    endDate !== undefined;

  const {
    data: movements,
    error,
    errorUpdateCount,
    dataUpdatedAt,
    isError,
    isFetching,
    isPending,
    isPlaceholderData,
    isSuccess,
    refetch,
  } = useQuery({
    queryKey: [...INVENTORY_MOVEMENTS_QUERY_KEY, filters],
    queryFn: () => getInventoryMovements(filters),
    retry: false,
    placeholderData: keepPreviousData,
  });

  const productsQuery = useQuery({
    queryKey: PRODUCTS_QUERY_KEY,
    queryFn: getProducts,
    retry: false,
  });

  const products = useMemo(
    () =>
      [...(productsQuery.data ?? [])].sort((first, second) =>
        first.name.localeCompare(second.name, "es"),
      ),
    [productsQuery.data],
  );

  const productsById = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products],
  );

  const rows = useMemo<InventoryMovementRow[]>(
    () =>
      (movements ?? []).map((movement) => ({
        ...movement,
        productName:
          productsById.get(movement.productId)?.name ??
          "Producto no disponible",
      })),
    [movements, productsById],
  );

  const filtersHeadingRef = useRef<HTMLHeadingElement>(null);

  function clearFilters() {
    setProductFilter("all");
    setTypeFilter("all");
    setStartDate(undefined);
    setEndDate(undefined);
    // Los botones «Limpiar filtros» se desmontan al no haber filtros: llevamos
    // el foco al encabezado de filtros para que no caiga en <body>.
    filtersHeadingRef.current?.focus();
  }

  // Reintento lanzado desde el ErrorState. Guardamos el error mostrado, el
  // contador de errores y la fecha de los datos en ese momento: el reintento
  // sigue en curso mientras no llegue ni un error nuevo ni datos nuevos. No basta con
  // `isPending`: si el error llegó tras cambiar un filtro, keepPreviousData
  // devuelve los datos del filtro anterior (`isPlaceholderData`) y la consulta
  // deja de estar «pending» durante el reintento. Así el ErrorState (y el foco
  // en «Reintentar») sigue montado y su mensaje no cambia hasta el resultado.
  const [retry, setRetry] = useState<{
    error: unknown;
    filterSignature: string;
    errorUpdateCount: number;
    dataUpdatedAt: number;
  } | null>(null);

  const isRetryingAfterError =
    retry !== null &&
    retry.filterSignature === filterSignature &&
    retry.errorUpdateCount === errorUpdateCount &&
    retry.dataUpdatedAt === dataUpdatedAt;

  // Terminado el reintento se olvida la instantánea, para que no pueda volver
  // a coincidir más adelante (p. ej. si la consulta se recrea en la caché).
  if (retry !== null && !isRetryingAfterError) {
    setRetry(null);
  }

  function retryAfterError() {
    setRetry({ error, filterSignature, errorUpdateCount, dataUpdatedAt });
    return refetch();
  }

  const displayedError = isRetryingAfterError ? retry.error : error;

  let content: ReactNode;

  if (isPending && !isRetryingAfterError) {
    content = (
      <LoadingState
        title="Cargando los movimientos"
        description="Estamos consultando las entradas, ventas, ajustes y cancelaciones del inventario."
      />
    );
  } else if (isError || isRetryingAfterError) {
    content = (
      <ErrorState
        title="No pudimos cargar los movimientos"
        description={getInventoryErrorMessage(
          displayedError,
          "Revisa tu conexión e inténtalo de nuevo.",
        )}
        actions={
          <RetryButton
            onRetry={retryAfterError}
            isRetrying={isFetching || isRetryingAfterError}
            focusTarget={MOVEMENTS_TITLE_ID}
          />
        }
        secondaryAction={
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
          >
            <Link to="/productos">
              <ArrowLeft />
              Volver a productos
            </Link>
          </Button>
        }
      />
    );
  } else if (
    isSuccess &&
    !isPlaceholderData &&
    rows.length === 0 &&
    !hasFilters
  ) {
    content = (
      <EmptyState
        icon={ArrowLeftRight}
        title="Todavía no hay movimientos"
        description="Cuando registres entradas, ventas, ajustes o cancelaciones, aparecerán aquí con su fecha y efecto en el stock."
        actions={
          <Button asChild>
            <Link to="/productos">
              <ArrowLeft />
              Ir a productos
            </Link>
          </Button>
        }
      />
    );
  } else {
    content = (
      <div className="space-y-8">
        <InventoryMovementFilters
          products={products}
          isLoadingProducts={productsQuery.isPending}
          productFilter={productFilter}
          onProductFilterChange={setProductFilter}
          typeFilter={typeFilter}
          onTypeFilterChange={setTypeFilter}
          startDate={startDate}
          onStartDateChange={setStartDate}
          endDate={endDate}
          onEndDateChange={setEndDate}
          hasFilters={hasFilters}
          onClearFilters={clearFilters}
          headingRef={filtersHeadingRef}
        />

        {rows.length > 0 ? (
          <InventoryMovementStats rows={rows} hasFilters={hasFilters} />
        ) : null}

        <InventoryMovementsTable
          rows={rows}
          isFetching={isFetching}
          filterSignature={filterSignature}
          hasFilters={hasFilters}
          onClearFilters={clearFilters}
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Movimientos de inventario"
        description="Consulta las entradas, ventas, ajustes y cancelaciones que modificaron el stock."
        action={
          <Button asChild variant="outline">
            <Link to="/productos">
              <ArrowLeft />
              Volver a productos
            </Link>
          </Button>
        }
      />

      {content}
    </div>
  );
}

export { InventoryMovements };
