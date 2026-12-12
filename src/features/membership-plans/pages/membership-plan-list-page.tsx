import { Layers, Plus } from "lucide-react";
import { useRef, useState } from "react";

import { PageHeader } from "@/shared/ui/atoms/page-header";
import { QueryStateView } from "@/shared/ui/organisms/query-state-view";
import { EmptyState } from "@/shared/ui/molecules/state-view";
import { Button } from "@/shared/ui";

import { MembershipPlanTable } from "../components/membership-plan-table";
import { PlanCreateDialog } from "../components/plan-create-dialog";
import { PlanEditDialog } from "../components/plan-edit-dialog";
import { PLAN_LIST_HEADING_ID } from "../components/plan-list-heading";
import { PlanStats } from "../components/plan-stats";
import { PlanStatusToggleDialog } from "../components/plan-status-toggle-dialog";
import { getPlanListErrorMessage } from "../hooks/get-plan-list-error-message";
import { usePlanListDialogs } from "../hooks/use-plan-list-dialogs";
import { usePlansQuery } from "../hooks/use-plans-query";

function MembershipPlanList() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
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
            <Plus aria-hidden="true" />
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
            actions={
              <Button onClick={() => setIsCreateOpen(true)}>
                <Plus aria-hidden="true" />
                Crea tu primer plan
              </Button>
            }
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

      <PlanCreateDialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        fallbackFocus={createButtonRef}
      />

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
