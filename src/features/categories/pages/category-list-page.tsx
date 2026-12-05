import { Layers, Plus } from "lucide-react";

import { PageHeader } from "@/shared/ui/atoms/page-header";
import { QueryStateView } from "@/shared/ui/organisms/query-state-view";
import { EmptyState } from "@/shared/ui/molecules/state-view";
import { Button } from "@/shared/ui";
import { CategoryFormDialog } from "@/features/categories/components/category-form-dialog";
import { CATEGORY_LIST_HEADING_ID } from "@/features/categories/components/category-list-heading";
import { CategoryStats } from "@/features/categories/components/category-stats";
import { CategoryStatusDialog } from "@/features/categories/components/category-status-dialog";
import { CategoryTable } from "@/features/categories/components/category-table";
import { useCategoryListPage } from "@/features/categories/hooks/use-category-list-page";

function CategoryList() {
  const {
    categoriesQuery,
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
    <div className="space-y-8">
      <PageHeader
        title="Categorías"
        description="Organiza y clasifica los productos de tu inventario de forma eficiente."
        action={
          <Button onClick={openCreateDialog}>
            <Plus />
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
          <>
            <CategoryStats categories={categories} />
            <CategoryTable
              categories={categories}
              meta={tableMeta}
              isBusy={isRefreshing}
            />
          </>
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
