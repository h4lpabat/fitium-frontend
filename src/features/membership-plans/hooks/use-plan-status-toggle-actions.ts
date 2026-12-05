import { queryKeys } from "@/shared/api/query-keys";

import {
  changeStatusPlan,
  getMembershipPlans,
  getPlanErrorMessage,
} from "../api/membership-plan.api";

/**
 * Estado real en el servidor antes de cambiarlo; `null` si ya no existe.
 * No hay GET /membership-plans/:id: se vuelve a pedir la lista completa. Se
 * llama directo (sin escribir en la caché de la lista) para que un fallo de la
 * pre-lectura no sustituya la tabla por la pantalla de error.
 */
async function getPlanCurrentStatus(id: string): Promise<boolean | null> {
  const plans = await getMembershipPlans();
  return plans.find((plan) => plan.id === id)?.status ?? null;
}

const PLAN_STATUS_TOGGLE_ACTIONS = {
  queryKey: queryKeys.plans.all,
  getCurrentStatus: getPlanCurrentStatus,
  toggleStatus: changeStatusPlan,
  getErrorMessage: getPlanErrorMessage,
};

/** Lecturas y escrituras que necesita `StatusToggleDialog` para un plan. */
export function usePlanStatusToggleActions() {
  return PLAN_STATUS_TOGGLE_ACTIONS;
}
