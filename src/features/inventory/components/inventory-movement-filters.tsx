import { RotateCcw } from "lucide-react";
import type { RefObject } from "react";

import { INVENTORY_FILTERS_TITLE_ID } from "@/features/inventory/components/inventory-movement-heading-ids";
import { InventoryMovementTypeFilter } from "@/features/inventory/components/inventory-movement-type-filter";
import type { InventoryMovementTypeFilter as TypeFilter } from "@/features/inventory/types/inventory.type";
import { Button } from "@/shared/ui/atoms/button";
import { Label } from "@/shared/ui/atoms/label";
import { SearchableSelect } from "@/shared/ui/molecules/searchable-select";
import { DatePicker } from "@/shared/ui/organisms/date-picker";
import { formatDisplayName } from "@/shared/utils/display-text";
import { cn } from "@/shared/utils/utils";

/** Headings focused by script: visible ring only with the keyboard. */
const focusableHeadingClassName =
  "rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

type InventoryMovementFiltersProps = {
  products: Array<{ id: string; name: string }>;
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
  /** Focus target after "Limpiar filtros" (the button unmounts). */
  headingRef: RefObject<HTMLHeadingElement | null>;
};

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
}: InventoryMovementFiltersProps) {
  return (
    <section
      aria-labelledby={INVENTORY_FILTERS_TITLE_ID}
      className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h2
            ref={headingRef}
            id={INVENTORY_FILTERS_TITLE_ID}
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

      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-12">
        <div className="min-w-0 space-y-2 sm:col-span-2 xl:col-span-3">
          <Label htmlFor="inventory-product-filter">Producto</Label>
          <SearchableSelect
            id="inventory-product-filter"
            aria-label="Filtrar por producto"
            value={productFilter}
            onValueChange={onProductFilterChange}
            options={[
              { value: "all", label: "Todos los productos" },
              ...products.map((product) => ({
                value: product.id,
                label: formatDisplayName(product.name),
              })),
            ]}
            pinnedValues={["all"]}
            searchLabel="Buscar producto"
            searchPlaceholder="Buscar producto…"
            emptyMessage="Ningún producto coincide"
            disabled={isLoadingProducts || products.length === 0}
          />
        </div>

        <InventoryMovementTypeFilter
          typeFilter={typeFilter}
          onTypeFilterChange={onTypeFilterChange}
        />

        <div className="min-w-0 space-y-2 xl:col-span-2">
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

        <div className="min-w-0 space-y-2 xl:col-span-2">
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

export { InventoryMovementFilters };
