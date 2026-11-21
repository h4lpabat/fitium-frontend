import { Ban, CheckCircle2, Pencil } from "lucide-react";

import type { MembershipPlan } from "@/api/membership-plan.api";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";

import type { PlanTableMeta } from "./membership-plan.features";

function MembershipPlanActionsCell({
  plan,
  meta,
}: {
  plan: MembershipPlan;
  meta?: PlanTableMeta;
}) {
  return (
    <div className="flex justify-end gap-1">
      <Button
        variant="ghost"
        size="icon-sm"
        className="rounded-full"
        aria-label={`Editar ${plan.name}`}
        onClick={(event) => meta?.onEditPlan(plan, event.currentTarget)}
      >
        <Pencil aria-hidden="true" />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        className={cn(
          "rounded-full",
          plan.status
            ? "text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            : "text-muted-foreground hover:bg-success/10 hover:text-success",
        )}
        aria-label={
          plan.status ? `Desactivar ${plan.name}` : `Activar ${plan.name}`
        }
        disabled={meta?.isStatusChangeDisabled}
        onClick={(event) => meta?.onChangePlanStatus(plan, event.currentTarget)}
      >
        {plan.status ? (
          <Ban aria-hidden="true" />
        ) : (
          <CheckCircle2 aria-hidden="true" />
        )}
      </Button>
    </div>
  );
}

export { MembershipPlanActionsCell };
