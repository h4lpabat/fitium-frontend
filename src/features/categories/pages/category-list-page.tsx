import { Layers, Plus } from "lucide-react";

import { PageHeader } from "@/shared/ui/atoms/page-header";
import { QueryStateView } from "@/shared/ui/organisms/query-state-view";
import { EmptyState } from "@/shared/ui/molecules/state-view";
import { Button } from "@/shared/ui";
import { CategoryFormDialog } from "@/features/categories/components/category-form-dialog";
import { CATEGORY_LIST_HEADING_ID } from "@/features/categories/components/category-list-heading";
import { CategoryStatusDialog } from "@/features/categories/components/category-status-dialog";
import { CategoryTable } from "@/features/categories/components/category-table";
import { useCategoryListPage } from "@/features/categories/hooks/use-category-list-page";

function CategoryList() {
  const {
    categoriesQuery,
    statusFilter,
    setStatusFilter,
    openDialog,
    selectedCategory,
    statusItem,
    tableMeta,
    openCreateDialog,
    getDialogOpenChangeHandler,
    getRowTrigger,
    getLoadErrorMessage,
  } = useCategoryListPage();

  return (
    <div className="space-y-4">
      <PageHeader
        title="Categorías"
        isCompact
        action={
          <Button size="sm" onClick={openCreateDialog}>
            <Plus aria-hidden="true" />
            Nueva categoría
          </Button>
        }
      />

      <QueryStateView
        query={categoriesQuery}
        loadingTitle="Cargando categorías"
        loadingDescription="Estamos consultando el catálogo de categorías registradas."
        errorTitle="No pudimos cargar las categorías"
        getErrorMessage={getLoadErrorMessage}
        focusTarget={CATEGORY_LIST_HEADING_ID}
        isEmpty={(categories) => categories.length === 0}
        empty={
          <EmptyState
            icon={Layers}
            title="Todavía no hay categorías"
            description="Crea tu primera categoría para empezar a organizar los productos y el inventario."
          />
        }
      >
        {(categories, { isRefreshing }) => (
          <CategoryTable
            categories={categories}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            meta={tableMeta}
            isBusy={isRefreshing}
          />
        )}
      </QueryStateView>

      <CategoryFormDialog
        mode="create"
        open={openDialog === "create"}
        onOpenChange={getDialogOpenChangeHandler("create")}
      />

      <CategoryFormDialog
        mode="edit"
        open={openDialog === "edit"}
        onOpenChange={getDialogOpenChangeHandler("edit")}
        category={selectedCategory}
        returnFocusTo={getRowTrigger}
      />

      <CategoryStatusDialog
        open={openDialog === "status"}
        onOpenChange={getDialogOpenChangeHandler("status")}
        item={statusItem}
        returnFocusTo={getRowTrigger}
      />
    </div>
  );
}

export { CategoryList };
