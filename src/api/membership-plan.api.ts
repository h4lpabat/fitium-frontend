import { getApiErrorMessage, http, type ApiResponse } from "@/api/http";

export type MembershipPlan = {
  id: string;
  name: string;
  price: number;
  status: boolean;
  durationDays: number;
  durationMonths: number;
};

export async function getMembershipPlans(): Promise<MembershipPlan[]> {
  const response =
    await http.get<ApiResponse<MembershipPlan[]>>("/membership-plans");

  return response.data.data;
}

export async function createMembershipPlan(
  name: string,
): Promise<MembershipPlan> {
  const response = await http.post<ApiResponse<MembershipPlan>>(
    "/membership-plans",
    {
      name,
    },
  );

  return response.data.data;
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
