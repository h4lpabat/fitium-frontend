import {
  StatusToggleDialog,
  type StatusToggleEntity,
  type StatusToggleItem,
} from "@/shared/ui/organisms/status-toggle-dialog";
import { useCategoryStatusToggle } from "@/features/categories/hooks/use-category-status-toggle";

import { focusCategoryListHeading } from "./category-list-heading";

const CATEGORY_ENTITY: StatusToggleEntity = {
  noun: "categoría",
  gender: "feminine",
};

const STATUS_DESCRIPTIONS = {
  deactivate:
    "Dejará de estar disponible para clasificar productos. Los productos asociados se conservan.",
  activate:
    "Volverá a estar disponible para clasificar los productos del inventario.",
};

const STATUS_SUCCESS_DESCRIPTIONS = {
  deactivate: "La categoría dejó de estar disponible para clasificar productos.",
  activate: "La categoría volvió a estar disponible para clasificar productos.",
};

type CategoryStatusDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: StatusToggleItem | null;
  returnFocusTo: () => HTMLElement | null;
};

/** Confirmación para activar o desactivar una categoría. */
function CategoryStatusDialog({
  open,
  onOpenChange,
  item,
  returnFocusTo,
}: CategoryStatusDialogProps) {
  const statusToggle = useCategoryStatusToggle();

  return (
    <StatusToggleDialog
      open={open}
      onOpenChange={onOpenChange}
      item={item}
      entity={CATEGORY_ENTITY}
      descriptions={STATUS_DESCRIPTIONS}
      successDescriptions={STATUS_SUCCESS_DESCRIPTIONS}
      queryKey={statusToggle.queryKey}
      getCurrentStatus={statusToggle.getCurrentStatus}
      toggleStatus={statusToggle.toggleStatus}
      getErrorMessage={statusToggle.getErrorMessage}
      returnFocusTo={returnFocusTo}
      fallbackFocus={focusCategoryListHeading}
    />
  );
}

export { CategoryStatusDialog };
