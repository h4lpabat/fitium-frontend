import { useId } from "react";

import { SearchableSelect } from "@/shared/ui/molecules/searchable-select";
import { formatDisplayName } from "@/shared/utils/display-text";

import type { SaleCategoryOption } from "../types/sale-cart";
import { ALL_SALE_CATEGORIES } from "../utils/sale-catalog";

type SaleCategoryFilterProps = {
  categories: readonly SaleCategoryOption[];
  activeCategoryId: string;
  onCategoryChange: (categoryId: string) => void;
};

/** Category picker with search: it takes one line however many there are. */
function SaleCategoryFilter({
  categories,
  activeCategoryId,
  onCategoryChange,
}: SaleCategoryFilterProps) {
  const categorySelectId = useId();

  return (
    <SearchableSelect
      id={categorySelectId}
      aria-label="Categoría"
      value={activeCategoryId}
      onValueChange={onCategoryChange}
      options={categories.map((category) => ({
        value: category.id,
        label: formatDisplayName(category.name),
      }))}
      pinnedValues={[ALL_SALE_CATEGORIES]}
      searchLabel="Buscar categoría"
      searchPlaceholder="Buscar categoría…"
      emptyMessage="No hay categorías con ese nombre."
    />
  );
}

export { SaleCategoryFilter };
