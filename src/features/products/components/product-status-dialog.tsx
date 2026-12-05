import {
  StatusToggleDialog,
  type StatusToggleEntity,
  type StatusToggleItem,
} from "@/shared/ui/organisms/status-toggle-dialog";
import { useProductStatusToggle } from "@/features/products/hooks/use-product-status-toggle";

import { focusProductListHeading } from "./product-list-heading";

const PRODUCT_ENTITY: StatusToggleEntity = {
  noun: "producto",
  gender: "masculine",
};

const STATUS_DESCRIPTIONS = {
  deactivate:
    "Dejará de estar disponible para la venta. Su historial y existencias se conservan.",
  activate: "Volverá a estar disponible para la venta y el inventario.",
};

const STATUS_SUCCESS_DESCRIPTIONS = {
  deactivate: "El producto dejó de estar disponible para la venta.",
  activate: "El producto volvió a estar disponible para la venta.",
};

type ProductStatusDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: StatusToggleItem | null;
  returnFocusTo: () => HTMLElement | null;
};

/** Confirmation to activate or deactivate a product. */
function ProductStatusDialog({
  open,
  onOpenChange,
  item,
  returnFocusTo,
}: ProductStatusDialogProps) {
  const statusToggle = useProductStatusToggle();

  return (
    <StatusToggleDialog
      open={open}
      onOpenChange={onOpenChange}
      item={item}
      entity={PRODUCT_ENTITY}
      descriptions={STATUS_DESCRIPTIONS}
      successDescriptions={STATUS_SUCCESS_DESCRIPTIONS}
      queryKey={statusToggle.queryKey}
      getCurrentStatus={statusToggle.getCurrentStatus}
      toggleStatus={statusToggle.toggleStatus}
      getErrorMessage={statusToggle.getErrorMessage}
      returnFocusTo={returnFocusTo}
      fallbackFocus={focusProductListHeading}
    />
  );
}

export { ProductStatusDialog };
