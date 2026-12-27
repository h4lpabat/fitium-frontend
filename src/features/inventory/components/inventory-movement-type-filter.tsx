import type { InventoryMovementTypeFilter as TypeFilter } from "@/features/inventory/types/inventory.type";
import { INVENTORY_TYPE_FILTER_LABELS } from "@/features/inventory/utils/inventory-movement-filter-summary";
import { cn } from "@/shared/utils/utils";

const typeFilterOptions = Object.entries(INVENTORY_TYPE_FILTER_LABELS).map(
  ([value, label]) => ({ value: value as TypeFilter, label }),
);

/** Toggle-button group that filters movements by type. */
function InventoryMovementTypeFilter({
  typeFilter,
  onTypeFilterChange,
}: {
  typeFilter: TypeFilter;
  onTypeFilterChange: (value: TypeFilter) => void;
}) {
  return (
    <div className="min-w-0 space-y-2 sm:col-span-2 xl:col-span-5">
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
  );
}

export { InventoryMovementTypeFilter };
