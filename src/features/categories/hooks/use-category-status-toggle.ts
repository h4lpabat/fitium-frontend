import { queryKeys } from "@/shared/api/query-keys";
import {
  changeStatusCategory,
  getCategoryById,
  getCategoryErrorMessage,
} from "@/features/categories/api/category.api";
import { isNotFoundError } from "@/shared/hooks/use-safe-status-toggle";

/** Estado real en el servidor antes de cambiarlo; `null` si ya no existe. */
async function getCategoryCurrentStatus(id: string): Promise<boolean | null> {
  try {
    const category = await getCategoryById(id);
    return category.status;
  } catch (error) {
    if (isNotFoundError(error)) {
      return null;
    }
    throw error;
  }
}

const CATEGORY_STATUS_TOGGLE_OPTIONS = {
  queryKey: queryKeys.categories.all,
  getCurrentStatus: getCategoryCurrentStatus,
  toggleStatus: changeStatusCategory,
  getErrorMessage: getCategoryErrorMessage,
};

/** Conexión con el servidor que necesita `StatusToggleDialog` para categorías. */
export function useCategoryStatusToggle() {
  return CATEGORY_STATUS_TOGGLE_OPTIONS;
}
