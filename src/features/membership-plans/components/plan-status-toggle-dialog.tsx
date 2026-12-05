import {
  StatusToggleDialog,
  type StatusToggleEntity,
  type StatusToggleItem,
} from "@/shared/ui/organisms/status-toggle-dialog";

import { usePlanStatusToggleActions } from "../hooks/use-plan-status-toggle-actions";
import { focusPlanListHeading } from "./plan-list-heading";

const PLAN_ENTITY: StatusToggleEntity = {
  noun: "plan",
  gender: "masculine",
};

const STATUS_DESCRIPTIONS = {
  deactivate:
    "Dejará de aparecer al vender. Las membresías asociadas se conservan.",
  activate: "Volverá a estar disponible para crear membresías.",
};

const STATUS_SUCCESS_DESCRIPTIONS = {
  deactivate: "El plan dejó de estar disponible para crear membresías.",
  activate: "El plan volvió a estar disponible para crear membresías.",
};

type PlanStatusToggleDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: StatusToggleItem | null;
  returnFocusTo?: () => HTMLElement | null;
};

/** Activar / desactivar un plan, con la confirmación compartida. */
function PlanStatusToggleDialog({
  open,
  onOpenChange,
  item,
  returnFocusTo,
}: PlanStatusToggleDialogProps) {
  const { queryKey, getCurrentStatus, toggleStatus, getErrorMessage } =
    usePlanStatusToggleActions();

  return (
    <StatusToggleDialog
      open={open}
      onOpenChange={onOpenChange}
      item={item}
      entity={PLAN_ENTITY}
      descriptions={STATUS_DESCRIPTIONS}
      successDescriptions={STATUS_SUCCESS_DESCRIPTIONS}
      queryKey={queryKey}
      getCurrentStatus={getCurrentStatus}
      toggleStatus={toggleStatus}
      getErrorMessage={getErrorMessage}
      returnFocusTo={returnFocusTo}
      fallbackFocus={focusPlanListHeading}
    />
  );
}

export { PlanStatusToggleDialog };
