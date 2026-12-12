import { queryKeys } from "@/shared/api/query-keys";
import { useToastMutation } from "@/shared/hooks/use-toast-mutation";
import { formatDisplayName } from "@/shared/utils/display-text";

import {
  editPlan,
  getPlanErrorMessage,
} from "../api/membership-plan.api";
import type { MembershipPlan, PlanEditInput } from "../types/membership-plan";

type UseEditPlanMutationOptions = {
  /** Plan a editar; `null` hace fallar el envío sin llamar a la API. */
  plan: MembershipPlan | null;
  onSuccess: () => void;
};

/** Guarda nombre y precio del plan; el error se muestra dentro del diálogo. */
export function useEditPlanMutation({
  plan,
  onSuccess,
}: UseEditPlanMutationOptions) {
  return useToastMutation({
    mutationFn: ({ name, price }: PlanEditInput) => {
      if (!plan) {
        throw new Error("No se identificó el plan que se intenta editar.");
      }
      return editPlan(plan.id, name, price);
    },
    invalidateKeys: [queryKeys.plans.all],
    successToast: (_updatedPlan, { name }) => ({
      title: "Plan actualizado",
      description: `Los cambios de «${formatDisplayName(name)}» se guardaron.`,
    }),
    errorDisplay: "inline",
    errorFallback: "Revisa el nombre e inténtalo de nuevo.",
    getErrorMessage: getPlanErrorMessage,
    onSuccess,
  });
}
