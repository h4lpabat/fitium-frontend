import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { editPlan } from "@/features/membership-plans/api/membership-plan.api";
import { createTestQueryClient } from "@/shared/test/render";

import type { MembershipPlan } from "../types/membership-plan";
import { useEditPlanMutation } from "./use-edit-plan-mutation";

vi.mock("@/features/membership-plans/api/membership-plan.api", () => ({
  editPlan: vi.fn(),
  getPlanErrorMessage: (_error: unknown, fallback: string) =>
    `translated: ${fallback}`,
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

const monthlyPlan: MembershipPlan = {
  id: "plan-1",
  name: "Mensual",
  price: 50000,
  status: true,
  durationDays: 30,
  durationMonths: 1,
};

function setup(plan: MembershipPlan | null, onSuccess = vi.fn()) {
  const queryClient = createTestQueryClient();
  const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(
    () => useEditPlanMutation({ plan, onSuccess }),
    { wrapper },
  );
  return { result, invalidateQueries, onSuccess };
}

describe("useEditPlanMutation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("edits the selected plan, refreshes the list, toasts and calls onSuccess", async () => {
    vi.mocked(editPlan).mockResolvedValue({ ...monthlyPlan, price: 45000 });
    const { result, invalidateQueries, onSuccess } = setup(monthlyPlan);

    act(() => {
      result.current.mutate({ name: "Mensual Plus", price: 45000 });
    });

    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));
    expect(editPlan).toHaveBeenCalledWith("plan-1", "Mensual Plus", 45000);
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["plans"] });
    expect(toast.success).toHaveBeenCalledWith("Plan actualizado", {
      description: "Los cambios de «Mensual Plus» se guardaron.",
    });
  });

  it("exposes a translated inline error and does not toast it", async () => {
    vi.mocked(editPlan).mockRejectedValue(new Error("duplicado"));
    const { result, onSuccess } = setup(monthlyPlan);

    act(() => {
      result.current.mutate({ name: "Anual", price: 1000 });
    });

    await waitFor(() =>
      expect(result.current.errorMessage).toBe(
        "translated: Revisa el nombre e inténtalo de nuevo.",
      ),
    );
    expect(toast.error).not.toHaveBeenCalled();
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("fails without calling the API when no plan is selected", async () => {
    const { result } = setup(null);

    act(() => {
      result.current.mutate({ name: "Mensual", price: 50000 });
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(editPlan).not.toHaveBeenCalled();
  });
});
