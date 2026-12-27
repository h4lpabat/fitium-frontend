import { CalendarRange, RotateCcw } from "lucide-react";
import { useId, useState, type ReactNode } from "react";

import { Button } from "@/shared/ui/atoms/button";
import { Label } from "@/shared/ui/atoms/label";
import { SearchableSelect } from "@/shared/ui/molecules/searchable-select";
import { DatePicker } from "@/shared/ui/organisms/date-picker";
import { formatDisplayName } from "@/shared/utils/display-text";
import { cn } from "@/shared/utils/utils";

type InventoryMovementFiltersProps = {
  products: Array<{ id: string; name: string }>;
  isLoadingProducts: boolean;
  productFilter: string;
  onProductFilterChange: (value: string) => void;
  startDate?: Date;
  onStartDateChange: (date: Date | undefined) => void;
  endDate?: Date;
  onEndDateChange: (date: Date | undefined) => void;
  activeDateCount: number;
  hasFilters: boolean;
  onClearFilters: () => void;
  /** Order button of the list: it shares the line with the dates one. */
  sortToggle: ReactNode;
};

const DATE_FIELD_CLASS_NAME =
  "min-w-0 space-y-1 lg:flex lg:items-center lg:gap-2 lg:space-y-0";

/**
 * Product and date filters in one line from `lg`. Below, the dates open with
 * a button, so the list is not pushed down by fields that are rarely used.
 */
function InventoryMovementFilters({
  products,
  isLoadingProducts,
  productFilter,
  onProductFilterChange,
  startDate,
  onStartDateChange,
  endDate,
  onEndDateChange,
  activeDateCount,
  hasFilters,
  onClearFilters,
  sortToggle,
}: InventoryMovementFiltersProps) {
  const [areDatesOpen, setAreDatesOpen] = useState(false);
  const datesId = useId();

  return (
    <div className="flex w-full flex-wrap items-center gap-2 lg:gap-4">
      <div className="w-full min-w-0 sm:w-auto sm:flex-1">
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

      <Button
        variant="outline"
        aria-expanded={areDatesOpen}
        aria-controls={datesId}
        onClick={() => setAreDatesOpen((isOpen) => !isOpen)}
        className="max-sm:flex-1 lg:hidden"
      >
        <CalendarRange aria-hidden="true" />
        {activeDateCount > 0 ? `Fechas (${activeDateCount})` : "Fechas"}
      </Button>
      <div className="max-sm:flex-1 max-sm:*:w-full lg:hidden">{sortToggle}</div>

      <div
        id={datesId}
        className={cn(
          "w-full grid-cols-2 gap-2 lg:flex lg:w-auto lg:gap-4",
          areDatesOpen ? "grid" : "hidden",
        )}
      >
        <div className={DATE_FIELD_CLASS_NAME}>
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
            className="lg:w-40"
          />
        </div>
        <div className={DATE_FIELD_CLASS_NAME}>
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
            className="lg:w-40"
          />
        </div>
      </div>

      {hasFilters ? (
        <Button variant="ghost" onClick={onClearFilters} className="max-lg:w-full">
          <RotateCcw aria-hidden="true" />
          Limpiar filtros
        </Button>
      ) : null}
    </div>
  );
}

export { InventoryMovementFilters, type InventoryMovementFiltersProps };
