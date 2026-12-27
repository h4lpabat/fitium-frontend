import { Package } from "lucide-react";
import { useState } from "react";

import { QueryStateView } from "@/shared/ui/organisms/query-state-view";
import { EmptyState } from "@/shared/ui/molecules/state-view";
import { ProductCreateDialog } from "@/features/products/components/product-create-dialog";
import { ProductDetailDialog } from "@/features/products/components/product-detail-dialog";
import { ProductEditDialog } from "@/features/products/components/product-edit-dialog";
import { ProductInventoryMovementDialog } from "@/features/products/components/product-inventory-movement-dialog";
import { PRODUCT_LIST_HEADING_ID } from "@/features/products/components/product-list-heading";
import { ProductStatusDialog } from "@/features/products/components/product-status-dialog";
import { ProductTable } from "@/features/products/components/product-table";
import { ProductsPageHeader } from "@/features/products/components/products-page-header";
import { getProductListErrorMessage } from "@/features/products/hooks/get-product-list-error-message";
import { useProductCategories } from "@/features/products/hooks/use-product-categories";
import { useProductListDialogs } from "@/features/products/hooks/use-product-list-dialogs";
import { useProductsQuery } from "@/features/products/hooks/use-products-query";
import {
  ALL_CATEGORIES_FILTER,
  getInventoryValue,
  type ProductAvailabilityFilter,
} from "@/features/products/utils/product-stats";

function Products() {
  const productsQuery = useProductsQuery();
  const { categories, activeCategories, categoriesStatus } =
    useProductCategories();
  const [categoryFilter, setCategoryFilter] = useState(ALL_CATEGORIES_FILTER);
  const [availabilityFilter, setAvailabilityFilter] =
    useState<ProductAvailabilityFilter>("all");
  const {
    openDialog,
    selectedProduct,
    movementMode,
    tableMeta,
    statusItem,
    openCreateDialog,
    getDialogOpenChangeHandler,
    getRowTrigger,
  } = useProductListDialogs({ isRefreshing: productsQuery.isFetching });

  return (
    <div className="space-y-4">
      <ProductsPageHeader
        inventoryValue={
          productsQuery.isSuccess && productsQuery.data.length > 0
            ? getInventoryValue(productsQuery.data)
            : null
        }
        onCreateProductClick={openCreateDialog}
      />

      <QueryStateView
        query={productsQuery}
        loadingTitle="Cargando productos"
        loadingDescription="Estamos consultando el catálogo y las existencias del inventario."
        errorTitle="No pudimos cargar los productos"
        getErrorMessage={getProductListErrorMessage}
        focusTarget={PRODUCT_LIST_HEADING_ID}
        isEmpty={(rows) => rows.length === 0}
        empty={
          <EmptyState
            icon={Package}
            title="Todavía no hay productos"
            description="Registra tu primer producto para empezar a controlar el inventario y las existencias."
          />
        }
      >
        {(products, { isRefreshing }) => (
          <ProductTable
            products={products}
            categories={categories}
            categoryFilter={categoryFilter}
            onCategoryFilterChange={setCategoryFilter}
            availabilityFilter={availabilityFilter}
            onAvailabilityFilterChange={setAvailabilityFilter}
            meta={tableMeta}
            isBusy={isRefreshing}
          />
        )}
      </QueryStateView>

      <ProductCreateDialog
        open={openDialog === "create"}
        onOpenChange={getDialogOpenChangeHandler("create")}
        categories={activeCategories}
        categoriesStatus={categoriesStatus}
      />

      <ProductEditDialog
        open={openDialog === "edit"}
        onOpenChange={getDialogOpenChangeHandler("edit")}
        product={selectedProduct}
        categories={categories}
        categoriesStatus={categoriesStatus}
        returnFocusTo={getRowTrigger}
      />

      <ProductInventoryMovementDialog
        open={openDialog === "movement"}
        onOpenChange={getDialogOpenChangeHandler("movement")}
        product={selectedProduct}
        mode={movementMode}
        returnFocusTo={getRowTrigger}
      />

      <ProductStatusDialog
        open={openDialog === "status"}
        onOpenChange={getDialogOpenChangeHandler("status")}
        item={statusItem}
        returnFocusTo={getRowTrigger}
      />

      <ProductDetailDialog
        open={openDialog === "detail"}
        onOpenChange={getDialogOpenChangeHandler("detail")}
        product={selectedProduct}
        returnFocusTo={getRowTrigger}
      />
    </div>
  );
}

export { Products };
