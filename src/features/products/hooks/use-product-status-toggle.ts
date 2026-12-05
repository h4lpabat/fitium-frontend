import {
  changeProductStatus,
  getProductById,
  getProductErrorMessage,
} from "@/features/products/api/product.api";
import { queryKeys } from "@/shared/api/query-keys";
import { isNotFoundError } from "@/shared/hooks/use-safe-status-toggle";

/** Real status on the server before changing it; `null` if it no longer exists. */
async function getProductCurrentStatus(id: string): Promise<boolean | null> {
  try {
    const product = await getProductById(id);
    return product.isActive;
  } catch (error) {
    if (isNotFoundError(error)) {
      return null;
    }
    throw error;
  }
}

const PRODUCT_STATUS_TOGGLE_OPTIONS = {
  queryKey: queryKeys.products.all,
  getCurrentStatus: getProductCurrentStatus,
  toggleStatus: changeProductStatus,
  getErrorMessage: getProductErrorMessage,
};

/** Server connection that `StatusToggleDialog` needs for products. */
export function useProductStatusToggle() {
  return PRODUCT_STATUS_TOGGLE_OPTIONS;
}
