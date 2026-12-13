import { useCallback, useMemo, useRef, useState } from "react";

import type { StatusToggleItem } from "@/shared/ui/organisms/status-toggle-dialog";
import { formatDisplayName } from "@/shared/utils/display-text";

import type { PlanTableMeta } from "../components/membership-plan.columns";
import type { MembershipPlan } from "../types/membership-plan";

export type PlanRowDialog = "edit" | "status";

/**
 * Diálogos que se abren desde una fila: qué diálogo está abierto, la copia del
 * plan tomada al abrir (si la lista se recarga, el texto no cambia) y el botón
 * que lo abrió, para devolverle el foco.
 */
export function usePlanListDialogs() {
  const [openDialog, setOpenDialog] = useState<PlanRowDialog | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<MembershipPlan | null>(null);
  const rowTriggerRef = useRef<HTMLElement | null>(null);

  const openForRow = useCallback(
    (dialog: PlanRowDialog, plan: MembershipPlan, trigger: HTMLElement) => {
      rowTriggerRef.current = trigger;
      setSelectedPlan(plan);
      setOpenDialog(dialog);
    },
    [],
  );

  const tableMeta = useMemo<PlanTableMeta>(
    () => ({
      onEdit: (plan, trigger) => openForRow("edit", plan, trigger),
      onToggleStatus: (plan, trigger) => openForRow("status", plan, trigger),
    }),
    [openForRow],
  );

  const statusItem = useMemo<StatusToggleItem | null>(
    () =>
      selectedPlan
        ? {
            id: selectedPlan.id,
            // Quoted so the shared sentence reads "el plan «Mensual»" and never "el plan Plan …".
            name: `«${formatDisplayName(selectedPlan.name)}»`,
            active: selectedPlan.status,
          }
        : null,
    [selectedPlan],
  );

  const handleDialogOpenChange = (dialog: PlanRowDialog) => (isOpen: boolean) => {
    setOpenDialog(isOpen ? dialog : null);
  };

  const getRowTrigger = useCallback(() => rowTriggerRef.current, []);

  return {
    openDialog,
    selectedPlan,
    statusItem,
    tableMeta,
    handleDialogOpenChange,
    getRowTrigger,
  };
}
