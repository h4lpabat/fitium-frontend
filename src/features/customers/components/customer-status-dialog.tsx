import {
  StatusToggleDialog,
  type StatusToggleEntity,
  type StatusToggleItem,
} from "@/shared/ui/organisms/status-toggle-dialog";
import { useCustomerStatusToggle } from "@/features/customers/hooks/use-customer-status-toggle";

import { focusCustomerListHeading } from "./customer-list-heading";

const CUSTOMER_ENTITY: StatusToggleEntity = {
  noun: "cliente",
  gender: "masculine",
};

const STATUS_DESCRIPTIONS = {
  deactivate:
    "Dejará de estar disponible en la lista de clientes. Su historial se conserva.",
  activate: "Volverá a estar disponible en la lista de clientes.",
};

const STATUS_SUCCESS_DESCRIPTIONS = {
  deactivate: "El cliente dejó de estar disponible en la lista de clientes.",
  activate: "El cliente volvió a estar disponible en la lista de clientes.",
};

type CustomerStatusDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: StatusToggleItem | null;
  returnFocusTo: () => HTMLElement | null;
};

/** Confirmación para activar o desactivar un cliente. */
function CustomerStatusDialog({
  open,
  onOpenChange,
  item,
  returnFocusTo,
}: CustomerStatusDialogProps) {
  const statusToggle = useCustomerStatusToggle();

  return (
    <StatusToggleDialog
      open={open}
      onOpenChange={onOpenChange}
      item={item}
      entity={CUSTOMER_ENTITY}
      descriptions={STATUS_DESCRIPTIONS}
      successDescriptions={STATUS_SUCCESS_DESCRIPTIONS}
      queryKey={statusToggle.queryKey}
      getCurrentStatus={statusToggle.getCurrentStatus}
      toggleStatus={statusToggle.toggleStatus}
      getErrorMessage={statusToggle.getErrorMessage}
      returnFocusTo={returnFocusTo}
      fallbackFocus={focusCustomerListHeading}
    />
  );
}

export { CustomerStatusDialog };
