import { useCallback, useMemo, useRef, useState } from "react";

import type { StatusToggleItem } from "@/shared/ui/organisms/status-toggle-dialog";
import type { ProductTableMeta } from "@/features/products/components/product.columns";
import type { InventoryMovementMode } from "@/features/products/types/inventory-movement-form";
import type { ProductWithCategoryRow } from "@/features/products/types/product.type";
import { formatDisplayName } from "@/shared/utils/display-text";

export type ProductListDialog =
  | "create"
  | "edit"
  | "movement"
  | "status"
  | "detail";

type RowDialog = Exclude<ProductListDialog, "create">;

type UseProductListDialogsOptions = {
  /** While the list reloads its rows may be stale: status changes wait. */
  isRefreshing: boolean;
};

/** Which dialog of the products page is open and for which row. */
export function useProductListDialogs({
  isRefreshing,
}: UseProductListDialogsOptions) {
  const [openDialog, setOpenDialog] = useState<ProductListDialog | null>(null);
  // Snapshot taken on open: if the list reloads, the dialog text does not change.
  const [selectedProduct, setSelectedProduct] =
    useState<ProductWithCategoryRow | null>(null);
  const [movementMode, setMovementMode] =
    useState<InventoryMovementMode>("entry");
  // Row "Acciones para…" button: the menu items unmount when a dialog opens.
  const rowTriggerRef = useRef<HTMLElement | null>(null);

  const openForRow = useCallback(
    (
      dialog: RowDialog,
      product: ProductWithCategoryRow,
      trigger: HTMLElement,
    ) => {
      rowTriggerRef.current = trigger;
      setSelectedProduct(product);
      setOpenDialog(dialog);
    },
    [],
  );

  const tableMeta = useMemo<ProductTableMeta>(
    () => ({
      onSelectProduct: (product, trigger) =>
        openForRow("detail", product, trigger),
      onEditProduct: (product, trigger) => openForRow("edit", product, trigger),
      onEntryProduct: (product, trigger) => {
        setMovementMode("entry");
        openForRow("movement", product, trigger);
      },
      onAdjustmentProduct: (product, trigger) => {
        setMovementMode("adjustment");
        openForRow("movement", product, trigger);
      },
      onChangeProductStatus: (product, trigger) =>
        openForRow("status", product, trigger),
      isStatusChangeDisabled: isRefreshing,
    }),
    [openForRow, isRefreshing],
  );

  const statusItem = useMemo<StatusToggleItem | null>(
    () =>
      selectedProduct
        ? {
            id: selectedProduct.id,
            // Quoted so the shared sentence reads "el producto «Proteína whey»".
            name: `«${formatDisplayName(selectedProduct.name)}»`,
            active: selectedProduct.isActive,
          }
        : null,
    [selectedProduct],
  );

  const openCreateDialog = () => setOpenDialog("create");
  const getDialogOpenChangeHandler =
    (dialog: ProductListDialog) => (isOpen: boolean) => {
      setOpenDialog(isOpen ? dialog : null);
    };
  const getRowTrigger = () => rowTriggerRef.current;

  return {
    openDialog,
    selectedProduct,
    movementMode,
    tableMeta,
    statusItem,
    openCreateDialog,
    getDialogOpenChangeHandler,
    getRowTrigger,
  };
}
