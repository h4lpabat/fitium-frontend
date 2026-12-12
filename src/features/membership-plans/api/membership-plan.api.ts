import axios from "axios";

import { getApiErrorMessage, http, type ApiResponse } from "@/shared/api/http";

import type {
  CreatePlanRequest,
  MembershipPlan,
} from "../types/membership-plan";
import { parseMembershipPlanResponse } from "./membership-plan-response";

export type { MembershipPlan };
export { PlanResponseContractError } from "./membership-plan-response";

export async function getMembershipPlans(): Promise<MembershipPlan[]> {
  const response =
    await http.get<ApiResponse<MembershipPlan[]>>("/membership-plans");

  return response.data.data;
}

/** `POST /membership-plans`; the answer is validated before reaching the UI. */
export async function createMembershipPlan(
  request: CreatePlanRequest,
): Promise<MembershipPlan> {
  const response = await http.post<ApiResponse<unknown>>(
    "/membership-plans",
    request,
  );

  return parseMembershipPlanResponse(response.data.data);
}

export async function editPlan(
  id: string,
  name: string,
  price: number,
): Promise<MembershipPlan> {
  const response = await http.patch<ApiResponse<MembershipPlan>>(
    `/membership-plans/${id}`,
    {
      name,
      price,
    },
  );

  return response.data.data;
}

export async function changeStatusPlan(id: string): Promise<MembershipPlan> {
  const response = await http.patch<ApiResponse<MembershipPlan>>(
    `/membership-plans/change-status/${id}`,
  );

  return response.data.data;
}

export function getPlanErrorMessage(
  error: unknown,
  fallback = "No se pudo completar la operación. Inténtalo de nuevo.",
): string {
  return getApiErrorMessage(error, fallback);
}

/** `409` on create: the server already has a plan like this one (duplicate). */
export function isPlanNameConflictError(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 409;
}
