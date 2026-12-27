import { useCallback, useMemo, useRef, useState } from "react";

import type { StatusToggleItem } from "@/shared/ui/organisms/status-toggle-dialog";
import { getCategoryErrorMessage } from "@/features/categories/api/category.api";
import { formatDisplayName } from "@/shared/utils/display-text";
import type { StatusFilter } from "@/shared/utils/status-filter";
import type {
  Category,
  CategoryTableMeta,
} from "@/features/categories/types/category";

import { useCategoriesQuery } from "./use-categories-query";

export type CategoryDialog = "create" | "edit" | "status";

const LOAD_ERROR_FALLBACK = "Revisa tu conexión e inténtalo de nuevo.";

function getLoadErrorMessage(error: unknown) {
  return getCategoryErrorMessage(error, LOAD_ERROR_FALLBACK);
}

/** Estado de la página de categorías: listado, diálogo abierto y fila elegida. */
export function useCategoryListPage() {
  const categoriesQuery = useCategoriesQuery();

  // Kept here so it survives a failed reload of the list.
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [openDialog, setOpenDialog] = useState<CategoryDialog | null>(null);
  // Copia tomada al abrir: si la lista se recarga, el diálogo no cambia de texto.
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(
    null,
  );
  const rowTriggerRef = useRef<HTMLElement | null>(null);

  const openDialogForRow = useCallback(
    (dialog: "edit" | "status", category: Category, trigger: HTMLElement) => {
      rowTriggerRef.current = trigger;
      setSelectedCategory(category);
      setOpenDialog(dialog);
    },
    [],
  );

  const tableMeta = useMemo<CategoryTableMeta>(
    () => ({
      onEdit: (category, trigger) => openDialogForRow("edit", category, trigger),
      onToggleStatus: (category, trigger) =>
        openDialogForRow("status", category, trigger),
    }),
    [openDialogForRow],
  );

  const statusItem = useMemo<StatusToggleItem | null>(
    () =>
      selectedCategory
        ? {
            id: selectedCategory.id,
            // Quoted so the shared sentence reads "la categoría «Suplementos»".
            name: `«${formatDisplayName(selectedCategory.name)}»`,
            active: selectedCategory.status,
          }
        : null,
    [selectedCategory],
  );

  const openCreateDialog = () => setOpenDialog("create");
  const getDialogOpenChangeHandler =
    (dialog: CategoryDialog) => (isOpen: boolean) => {
      setOpenDialog(isOpen ? dialog : null);
    };
  const getRowTrigger = () => rowTriggerRef.current;

  return {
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
  };
}
