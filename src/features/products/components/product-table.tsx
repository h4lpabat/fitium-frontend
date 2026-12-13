import { ListDataTable } from "@/shared/ui/organisms/list-data-table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui";
import type { ProductCategoryOption } from "@/features/products/types/product-form";
import type { ProductWithCategoryRow } from "@/features/products/types/product.type";
import { getProductSearchText } from "@/features/products/utils/product";
import { ALL_CATEGORIES_FILTER } from "@/features/products/utils/product-stats";
import { formatDisplayName } from "@/shared/utils/display-text";
import { useListTable } from "@/shared/hooks/use-list-table";

import {
  productColumns,
  productFeatures,
  type ProductTableMeta,
} from "./product.columns";
import { PRODUCT_LIST_HEADING_ID } from "./product-list-heading";

const PRODUCTS_PAGE_SIZE = 10;

type ProductTableProps = {
  rows: ProductWithCategoryRow[];
  categories: ProductCategoryOption[];
  categoryFilter: string;
  onCategoryFilterChange: (categoryId: string) => void;
  meta: ProductTableMeta;
  isBusy: boolean;
};

/** Filter option name: inactive categories are told apart. */
function getCategoryFilterLabel(category: ProductCategoryOption) {
  const categoryName = formatDisplayName(category.name);
  return category.status ? categoryName : `${categoryName} (inactiva)`;
}

function getEmptyStateCopy(hasSearch: boolean, hasCategoryFilter: boolean) {
  if (hasSearch) {
    return {
      title: "Sin resultados",
      description: hasCategoryFilter
        ? "No hay productos que coincidan con la búsqueda y la categoría seleccionada."
        : "No hay productos que coincidan con la búsqueda.",
    };
  }
  if (hasCategoryFilter) {
    return {
      title: "No hay productos en esta categoría",
      description: "Prueba con otra categoría o limpia el filtro.",
    };
  }
  return {
    title: "Sin resultados",
    description: "No hay productos que coincidan con los filtros.",
  };
}

/** Searchable, sortable product catalog with a category filter. */
function ProductTable({
  rows,
  categories,
  categoryFilter,
  onCategoryFilterChange,
  meta,
  isBusy,
}: ProductTableProps) {
  const list = useListTable({
    features: productFeatures,
    columns: productColumns,
    data: rows,
    getRowId: (row) => row.id,
    meta,
    getSearchText: getProductSearchText,
    pageSize: PRODUCTS_PAGE_SIZE,
    filterKey: categoryFilter,
  });

  const hasCategoryFilter = categoryFilter !== ALL_CATEGORIES_FILTER;

  return (
    <ListDataTable
      list={list}
      title="Catálogo de productos"
      description="Consulta precios, existencias y categorías del inventario."
      headingProps={{ id: PRODUCT_LIST_HEADING_ID, tabIndex: -1 }}
      caption="Catálogo de productos"
      search={{ label: "Buscar productos", placeholder: "Buscar productos…" }}
      actions={
        <Select value={categoryFilter} onValueChange={onCategoryFilterChange}>
          <SelectTrigger
            aria-label="Filtrar por categoría"
            className="w-full sm:w-52"
          >
            <SelectValue placeholder="Todas las categorías" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_CATEGORIES_FILTER}>
              Todas las categorías
            </SelectItem>
            {categories.map((category) => (
              <SelectItem key={category.id} value={category.id}>
                {getCategoryFilterLabel(category)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      }
      empty={getEmptyStateCopy(list.hasSearch, hasCategoryFilter)}
      busy={isBusy}
    />
  );
}

export { ProductTable };
