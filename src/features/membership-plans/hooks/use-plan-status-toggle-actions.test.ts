import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  changeStatusPlan,
  getMembershipPlans,
} from "@/features/membership-plans/api/membership-plan.api";

import { usePlanStatusToggleActions } from "./use-plan-status-toggle-actions";

vi.mock("@/features/membership-plans/api/membership-plan.api", () => ({
  getMembershipPlans: vi.fn(),
  changeStatusPlan: vi.fn(),
  getPlanErrorMessage: (_error: unknown, fallback: string) =>
    `translated: ${fallback}`,
}));

const catalog = [
  {
    id: "plan-1",
    name: "Mensual",
    price: 50000,
    status: true,
    durationDays: 30,
    durationMonths: 1,
  },
  {
    id: "plan-2",
    name: "Anual",
    price: 400000,
    status: false,
    durationDays: 0,
    durationMonths: 12,
  },
];

describe("usePlanStatusToggleActions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("targets the plans list query key", () => {
    const { result } = renderHook(() => usePlanStatusToggleActions());
    expect(result.current.queryKey).toEqual(["plans"]);
  });

  it("reads the current server status of a plan from the list", async () => {
    vi.mocked(getMembershipPlans).mockResolvedValue(catalog);
    const { result } = renderHook(() => usePlanStatusToggleActions());

    await expect(result.current.getCurrentStatus("plan-1")).resolves.toBe(true);
    await expect(result.current.getCurrentStatus("plan-2")).resolves.toBe(false);
  });

  it("returns null when the plan no longer exists", async () => {
    vi.mocked(getMembershipPlans).mockResolvedValue(catalog);
    const { result } = renderHook(() => usePlanStatusToggleActions());

    await expect(result.current.getCurrentStatus("missing")).resolves.toBeNull();
  });

  it("toggles the status through the plan endpoint", async () => {
    vi.mocked(changeStatusPlan).mockResolvedValue({ ...catalog[0], status: false });
    const { result } = renderHook(() => usePlanStatusToggleActions());

    await result.current.toggleStatus("plan-1");
    expect(changeStatusPlan).toHaveBeenCalledWith("plan-1");
  });

  it("translates errors with the plan translator", () => {
    const { result } = renderHook(() => usePlanStatusToggleActions());
    expect(result.current.getErrorMessage(new Error("x"), "Falló")).toBe(
      "translated: Falló",
    );
  });

  it("keeps the same actions object across renders", () => {
    const { result, rerender } = renderHook(() => usePlanStatusToggleActions());
    const firstActions = result.current;
    rerender();
    expect(result.current).toBe(firstActions);
  });
});
