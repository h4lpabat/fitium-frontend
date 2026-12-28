import { Layers, Plus } from "lucide-react";
import { useRef, useState } from "react";

import { PageHeader } from "@/shared/ui/atoms/page-header";
import { QueryStateView } from "@/shared/ui/organisms/query-state-view";
import { EmptyState } from "@/shared/ui/molecules/state-view";
import { Button } from "@/shared/ui";
import type { StatusFilter } from "@/shared/utils/status-filter";

import { MembershipPlanTable } from "../components/membership-plan-table";
import { PlanCreateDialog } from "../components/plan-create-dialog";
import { PlanEditDialog } from "../components/plan-edit-dialog";
import { PLAN_LIST_HEADING_ID } from "../components/plan-list-heading";
import { PlanStatusToggleDialog } from "../components/plan-status-toggle-dialog";
import { getPlanListErrorMessage } from "../hooks/get-plan-list-error-message";
import { usePlanListDialogs } from "../hooks/use-plan-list-dialogs";
import { usePlansQuery } from "../hooks/use-plans-query";

function MembershipPlanList() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  // Kept here so it survives a failed reload of the list.
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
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
    <div className="space-y-4">
      <PageHeader
        title="Planes"
        isCompact
        action={
          <Button
            ref={createButtonRef}
            size="sm"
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
          <MembershipPlanTable
            plans={plans}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            meta={tableMeta}
            isBusy={isRefreshing}
          />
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
