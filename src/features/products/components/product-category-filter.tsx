import type { ProductCategoryOption } from "@/features/products/types/product-form";
import { ALL_CATEGORIES_FILTER } from "@/features/products/utils/product-stats";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui";
import { formatDisplayName } from "@/shared/utils/display-text";

type ProductCategoryFilterProps = {
  categories: ProductCategoryOption[];
  value: string;
  onValueChange: (categoryId: string) => void;
};

/** Filter option name: inactive categories are told apart. */
function getCategoryFilterLabel(category: ProductCategoryOption) {
  const categoryName = formatDisplayName(category.name);
  return category.status ? categoryName : `${categoryName} (inactiva)`;
}

/** Category filter of the catalog; on phones it takes its own line. */
function ProductCategoryFilter({
  categories,
  value,
  onValueChange,
}: ProductCategoryFilterProps) {
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger
        aria-label="Filtrar por categoría"
        className="w-full sm:w-52"
      >
        <SelectValue placeholder="Todas las categorías" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL_CATEGORIES_FILTER}>Todas las categorías</SelectItem>
        {categories.map((category) => (
          <SelectItem key={category.id} value={category.id}>
            {getCategoryFilterLabel(category)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export { ProductCategoryFilter, type ProductCategoryFilterProps };
