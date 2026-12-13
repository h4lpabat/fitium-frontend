import {
  createInventoryAdjustment,
  createInventoryEntry,
  getInventoryErrorMessage,
} from "@/features/inventory";
import {
  INVENTORY_MOVEMENT_COPY,
  type InventoryMovementFormValues,
  type InventoryMovementMode,
} from "@/features/products/types/inventory-movement-form";
import type { ProductWithCategoryRow } from "@/features/products/types/product.type";
import { queryKeys } from "@/shared/api/query-keys";
import { useToastMutation } from "@/shared/hooks/use-toast-mutation";
import { formatDisplayName } from "@/shared/utils/display-text";

type UseInventoryMovementMutationOptions = {
  mode: InventoryMovementMode;
  /** Product whose stock changes; `null` while none is selected. */
  product: ProductWithCategoryRow | null;
  onSaved: () => void;
};

/**
 * Registers an inventory entry or adjustment. An uncertain write (timeout)
 * shows the "we don't know if it was saved" notice and refreshes the list; it
 * is never retried automatically.
 */
export function useInventoryMovementMutation({
  mode,
  product,
  onSaved,
}: UseInventoryMovementMutationOptions) {
  const copy = INVENTORY_MOVEMENT_COPY[mode];

  return useToastMutation({
    mutationFn: (values: InventoryMovementFormValues) => {
      if (!product) {
        throw new Error("No se identificó el producto seleccionado.");
      }
      if (mode === "adjustment") {
        return createInventoryAdjustment({
          productId: product.id,
          targetStock: values.quantity,
        });
      }
      return createInventoryEntry({
        productId: product.id,
        quantity: values.quantity,
      });
    },
    invalidateKeys: [queryKeys.products.all],
    successToast: (_movement, values) =>
      copy.successToast(
        product ? formatDisplayName(product.name) : "el producto",
        values.quantity,
      ),
    errorDisplay: "inline",
    errorTitle: copy.errorTitle,
    errorFallback: copy.errorFallback,
    getErrorMessage: getInventoryErrorMessage,
    onSuccess: () => onSaved(),
  });
}
