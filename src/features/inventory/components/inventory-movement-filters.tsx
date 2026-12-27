import type { RefObject } from "react";

import { INVENTORY_FILTERS_TITLE_ID } from "@/features/inventory/components/inventory-movement-heading-ids";
import { InventoryMovementTypeFilter } from "@/features/inventory/components/inventory-movement-type-filter";
import type { InventoryMovementTypeFilter as TypeFilter } from "@/features/inventory/types/inventory.type";
import { getInventoryMovementFilterSummary } from "@/features/inventory/utils/inventory-movement-filter-summary";
import { Label } from "@/shared/ui/atoms/label";
import { SearchableSelect } from "@/shared/ui/molecules/searchable-select";
import { DatePicker } from "@/shared/ui/organisms/date-picker";
import { FilterPanel } from "@/shared/ui/organisms/filter-panel";
import { formatDisplayName } from "@/shared/utils/display-text";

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
  activeCount: number;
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
  activeCount,
  onClearFilters,
  headingRef,
}: InventoryMovementFiltersProps) {
  return (
    <FilterPanel
      titleId={INVENTORY_FILTERS_TITLE_ID}
      description="Acota los movimientos por producto, tipo o rango de fechas."
      summary={getInventoryMovementFilterSummary({
        products,
        productFilter,
        typeFilter,
        startDate,
        endDate,
      })}
      activeCount={activeCount}
      onClear={onClearFilters}
      headingRef={headingRef}
      contentClassName="grid gap-4 sm:grid-cols-2 xl:grid-cols-12"
    >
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
    </FilterPanel>
  );
}

export { InventoryMovementFilters };
