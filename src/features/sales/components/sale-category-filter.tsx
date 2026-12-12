import { formatDisplayName } from "@/shared/utils/display-text";
import { cn } from "@/shared/utils/utils";

import type { SaleCategoryOption } from "../types/sale-cart";

type SaleCategoryFilterProps = {
  categories: readonly SaleCategoryOption[];
  activeCategoryId: string;
  onCategoryChange: (categoryId: string) => void;
};

/** Toggle buttons «Todos», each product category and «Planes». */
function SaleCategoryFilter({
  categories,
  activeCategoryId,
  onCategoryChange,
}: SaleCategoryFilterProps) {
  return (
    <div
      role="group"
      aria-label="Filtrar por categoría"
      className="flex gap-2 overflow-x-auto pb-1"
    >
      {categories.map((category) => {
        const isActive = category.id === activeCategoryId;

        return (
          <button
            key={category.id}
            type="button"
            aria-pressed={isActive}
            onClick={() => onCategoryChange(category.id)}
            className={cn(
              "inline-flex h-11 shrink-0 items-center rounded-full px-4 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              isActive
                ? "bg-secondary font-semibold text-secondary-foreground shadow-xs"
                : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {formatDisplayName(category.name)}
          </button>
        );
      })}
    </div>
  );
}

export { SaleCategoryFilter };
