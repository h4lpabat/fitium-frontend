import { useMemo } from "react";

import type { ProductCategoryOption } from "@/features/products/types/product-form";
import type { ProductWithCategoryRow } from "@/features/products/types/product.type";
import { getProductSearchText } from "@/features/products/utils/product";
import {
  ALL_CATEGORIES_FILTER,
  filterProductsByAvailability,
  filterProductsByCategory,
  getProductAvailabilityOptions,
  type ProductAvailabilityFilter,
} from "@/features/products/utils/product-stats";
import { useListTable } from "@/shared/hooks/use-list-table";
import { useLostFocusFallback } from "@/shared/hooks/use-lost-focus-fallback";
import { Button } from "@/shared/ui";
import { CountFilterGroup } from "@/shared/ui/molecules/count-filter-group";
import { ListDataTable } from "@/shared/ui/organisms/list-data-table";
import { ListSortToggle } from "@/shared/ui/organisms/list-sort-toggle";

import { ProductCategoryFilter } from "./product-category-filter";
import { PRODUCT_LIST_HEADING_ID, focusProductListHeading } from "./product-list-heading";
import {
  productColumns,
  productFeatures,
  type ProductTableMeta,
} from "./product.columns";

const PRODUCTS_PAGE_SIZE = 10;
const ALPHABETICAL_ORDER = [{ id: "name", desc: false }];

type ProductTableProps = {
  /** Every product: the filters are applied here. */
  products: ProductWithCategoryRow[];
  categories: ProductCategoryOption[];
  categoryFilter: string;
  onCategoryFilterChange: (categoryId: string) => void;
  availabilityFilter: ProductAvailabilityFilter;
  onAvailabilityFilterChange: (filter: ProductAvailabilityFilter) => void;
  meta: ProductTableMeta;
  isBusy: boolean;
};

function getEmptyStateCopy(hasSearch: boolean, isCategoryEmpty: boolean) {
  if (isCategoryEmpty) {
    return {
      title: "No hay productos en esta categoría",
      description: "Prueba con otra categoría o mira todos los productos.",
    };
  }
  return {
    title: "Sin resultados",
    description: hasSearch
      ? "No hay productos que coincidan con la búsqueda y los filtros elegidos."
      : "No hay productos que coincidan con los filtros elegidos.",
  };
}

/** Compact catalog: figures that filter, search with category and dense rows. */
function ProductTable({
  products,
  categories,
  categoryFilter,
  onCategoryFilterChange,
  availabilityFilter,
  onAvailabilityFilterChange,
  meta,
  isBusy,
}: ProductTableProps) {
  const categoryProducts = useMemo(
    () => filterProductsByCategory(products, categoryFilter),
    [products, categoryFilter],
  );
  const filteredProducts = useMemo(
    () => filterProductsByAvailability(categoryProducts, availabilityFilter),
    [categoryProducts, availabilityFilter],
  );
  const list = useListTable({
    features: productFeatures,
    columns: productColumns,
    data: filteredProducts,
    getRowId: (row) => row.id,
    meta,
    getSearchText: getProductSearchText,
    pageSize: PRODUCTS_PAGE_SIZE,
    filterKey: `${categoryFilter}|${availabilityFilter}`,
    initialSorting: ALPHABETICAL_ORDER,
  });
  const lostFocusHandlers = useLostFocusFallback(focusProductListHeading);

  function handleShowAllButtonClick() {
    list.setSearch("");
    onCategoryFilterChange(ALL_CATEGORIES_FILTER);
    onAvailabilityFilterChange("all");
  }

  return (
    <div {...lostFocusHandlers}>
      <ListDataTable
        list={list}
        title="Catálogo de productos"
        rowLayout="rows"
        summary={
          <CountFilterGroup
            label="Filtrar por disponibilidad"
            options={getProductAvailabilityOptions(categoryProducts)}
            value={availabilityFilter}
            onValueChange={onAvailabilityFilterChange}
          />
        }
        headingProps={{ id: PRODUCT_LIST_HEADING_ID, tabIndex: -1 }}
        caption="Catálogo de productos"
        search={{ label: "Buscar productos", placeholder: "Buscar productos…" }}
        actions={
          <>
            <ListSortToggle table={list.table} columnId="name" />
            <ProductCategoryFilter
              categories={categories}
              value={categoryFilter}
              onValueChange={onCategoryFilterChange}
            />
          </>
        }
        empty={{
          ...getEmptyStateCopy(list.hasSearch, categoryProducts.length === 0),
          action: (
            <Button variant="outline" onClick={handleShowAllButtonClick}>
              Ver todos los productos
            </Button>
          ),
        }}
        busy={isBusy}
      />
    </div>
  );
}

export { ProductTable };
