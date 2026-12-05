import { Layers, Plus } from "lucide-react";
import { useRef, useState } from "react";

import { PageHeader } from "@/shared/ui/atoms/page-header";
import { QueryStateView } from "@/shared/ui/organisms/query-state-view";
import { EmptyState } from "@/shared/ui/molecules/state-view";
import { Button } from "@/shared/ui";

import { MembershipPlanTable } from "../components/membership-plan-table";
import { PlanEditDialog } from "../components/plan-edit-dialog";
import { PLAN_LIST_HEADING_ID } from "../components/plan-list-heading";
import { PlanStats } from "../components/plan-stats";
import { PlanStatusToggleDialog } from "../components/plan-status-toggle-dialog";
import { getPlanListErrorMessage } from "../hooks/get-plan-list-error-message";
import { usePlanListDialogs } from "../hooks/use-plan-list-dialogs";
import { usePlansQuery } from "../hooks/use-plans-query";

function MembershipPlanList() {
  // "Nuevo plan" está pendiente (diálogo de creación desactivado más abajo).
  // El prefijo "_" evita el aviso de variable sin usar sin cambiar nada.
  const [_isCreateOpen, setIsCreateOpen] = useState(false);
  const createButtonRef = useRef<HTMLButtonElement>(null);

  const plansQuery = usePlansQuery();
  const {
    openDialog,
    selectedPlan,
    statusItem,
    tableMeta,
    handleDialogOpenChange,
    getRowTrigger,
  } = usePlanListDialogs();

  // Se usará al reactivar el diálogo de "Nuevo plan" (ver bloque comentado):
  // const restoreCreateFocus = useCallback((event: Event) => {
  //   event.preventDefault();
  //   createButtonRef.current?.focus();
  // }, []);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Planes"
        description="Organiza y clasifica los planes de tu negocio de forma eficiente."
        action={
          <Button
            ref={createButtonRef}
            onClick={() => setIsCreateOpen(true)}
          >
            <Plus />
            Nuevo plan
          </Button>
        }
      />

      <QueryStateView
        query={plansQuery}
        loadingTitle="Cargando planes"
        loadingDescription="Estamos consultando el catálogo de planes registrados."
        errorTitle="No pudimos cargar los planes"
        getErrorMessage={getPlanListErrorMessage}
        focusTarget={PLAN_LIST_HEADING_ID}
        isEmpty={(plans) => plans.length === 0}
        empty={
          <EmptyState
            icon={Layers}
            title="Todavía no hay planes"
            description="Crea tu primer plan para empezar a organizar las membresías."
          />
        }
      >
        {(plans, { isRefreshing }) => (
          <>
            <PlanStats plans={plans} />
            <MembershipPlanTable
              plans={plans}
              meta={tableMeta}
              busy={isRefreshing}
            />
          </>
        )}
      </QueryStateView>

      {/* <PlanCreateDialog
        open={_isCreateOpen}
        onOpenChange={setIsCreateOpen}
        onCloseAutoFocus={restoreCreateFocus}
      />
*/}
      <PlanEditDialog
        open={openDialog === "edit"}
        onOpenChange={handleDialogOpenChange("edit")}
        plan={selectedPlan}
        returnFocusTo={getRowTrigger}
      />

      <PlanStatusToggleDialog
        open={openDialog === "status"}
        onOpenChange={handleDialogOpenChange("status")}
        item={statusItem}
        returnFocusTo={getRowTrigger}
      />
    </div>
  );
}

export { MembershipPlanList };
