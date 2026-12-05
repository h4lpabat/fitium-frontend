import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowLeft,
  ArrowLeftRight,
  ArrowUp,
  RotateCcw,
} from "lucide-react";
import { useMemo, useRef, useState, type RefObject } from "react";
import { Link } from "react-router-dom";

import { getInventoryErrorMessage, getInventoryMovements } from "@/api/inventory.api";
import { getProducts } from "@/api/product.api";
import { queryKeys } from "@/api/query-keys";
import {
  inventoryMovementColumns,
  inventoryMovementFeatures,
} from "@/columns/inventory-movement.columns";
import { ListDataTable } from "@/components/data-table/list-data-table";
import { PageHeader } from "@/components/page-header";
import { QueryStateView } from "@/components/query-state-view";
import { StatCard } from "@/components/stat-card";
import { EmptyState } from "@/components/state-view";
import {
  Button,
  DatePicker,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui";
import { useListTable } from "@/hooks/use-list-table";
import { formatQuantity, toCalendarDate } from "@/lib/inventory";
import { cn } from "@/lib/utils";
import type {
  InventoryMovementFilters as InventoryMovementFiltersState,
  InventoryMovementRow,
  InventoryMovementType,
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
                    "inline-flex h-8 items-center justify-center rounded-full px-3 text-sm pointer-coarse:h-11 font-medium whitespace-nowrap transition-colors duration-200 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none",
                    isActive
                      ? "bg-secondary font-semibold text-secondary-foreground"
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
  isRefreshing,
  filterSignature,
  hasFilters,
  onClearFilters,
}: {
  rows: InventoryMovementRow[];
  isRefreshing: boolean;
  filterSignature: string;
  hasFilters: boolean;
  onClearFilters: () => void;
}) {
  const list = useListTable({
    features: inventoryMovementFeatures,
    columns: inventoryMovementColumns,
    data: rows,
    getRowId: (row) => row.id,
    initialSorting: [{ id: "createdAt", desc: true }],
    filterKey: filterSignature,
  });

  return (
    <ListDataTable
      list={list}
      title="Movimientos registrados"
      description="Consulta el efecto de cada movimiento sobre el stock."
      headingProps={{ id: MOVEMENTS_TITLE_ID, tabIndex: -1 }}
      busy={isRefreshing}
      empty={{
        title: hasFilters
          ? "Sin movimientos con estos filtros"
          : "Sin movimientos",
        description: hasFilters
          ? "No hay movimientos que coincidan con los filtros seleccionados."
          : "No hay movimientos para mostrar.",
        action: hasFilters ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClearFilters}
          >
            <RotateCcw aria-hidden="true" />
            Limpiar filtros
          </Button>
        ) : undefined,
      }}
    />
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

  const movementsQuery = useQuery({
    queryKey: queryKeys.inventory.movements(filters),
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

  const movements = movementsQuery.data;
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

      <QueryStateView
        query={movementsQuery}
        retryScope={filterSignature}
        loadingTitle="Cargando los movimientos"
        loadingDescription="Estamos consultando las entradas, ventas, ajustes y cancelaciones del inventario."
        errorTitle="No pudimos cargar los movimientos"
        getErrorMessage={(error) =>
          getInventoryErrorMessage(
            error,
            "Revisa tu conexión e inténtalo de nuevo.",
          )
        }
        focusTarget={MOVEMENTS_TITLE_ID}
        errorSecondaryAction={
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
        isEmpty={(data) => data.length === 0 && !hasFilters}
        empty={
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
        }
      >
        {(_data, { isRefreshing }) => (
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
              isRefreshing={isRefreshing}
              filterSignature={filterSignature}
              hasFilters={hasFilters}
              onClearFilters={clearFilters}
            />
          </div>
        )}
      </QueryStateView>
    </div>
  );
}

export { InventoryMovements };
