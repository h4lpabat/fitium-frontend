import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { MembershipPlan } from "../types/membership-plan";
import { usePlanListDialogs } from "./use-plan-list-dialogs";

const monthlyPlan: MembershipPlan = {
  id: "plan-1",
  name: "Mensual",
  price: 50000,
  status: true,
  durationDays: 30,
  durationMonths: 1,
};

describe("usePlanListDialogs", () => {
  it("starts with every dialog closed and no selection", () => {
    const { result } = renderHook(() => usePlanListDialogs());

    expect(result.current.openDialog).toBeNull();
    expect(result.current.selectedPlan).toBeNull();
    expect(result.current.statusItem).toBeNull();
    expect(result.current.getRowTrigger()).toBeNull();
  });

  it("opens the edit dialog for the row and remembers its trigger", () => {
    const { result } = renderHook(() => usePlanListDialogs());
    const editButton = document.createElement("button");

    act(() => result.current.tableMeta.onEdit(monthlyPlan, editButton));

    expect(result.current.openDialog).toBe("edit");
    expect(result.current.selectedPlan).toBe(monthlyPlan);
    expect(result.current.getRowTrigger()).toBe(editButton);
  });

  it("opens the status dialog with the plan mapped to a toggle item", () => {
    const { result } = renderHook(() => usePlanListDialogs());
    const statusButton = document.createElement("button");

    act(() => result.current.tableMeta.onToggleStatus(monthlyPlan, statusButton));

    expect(result.current.openDialog).toBe("status");
    expect(result.current.statusItem).toEqual({
      id: "plan-1",
      name: "«Mensual»",
      active: true,
    });
    expect(result.current.getRowTrigger()).toBe(statusButton);
  });

  it("closes the dialog but keeps the selection for the exit animation", () => {
    const { result } = renderHook(() => usePlanListDialogs());

    act(() =>
      result.current.tableMeta.onEdit(monthlyPlan, document.createElement("button")),
    );
    act(() => result.current.handleDialogOpenChange("edit")(false));

    expect(result.current.openDialog).toBeNull();
    expect(result.current.selectedPlan).toBe(monthlyPlan);
  });

  it("keeps the table meta stable across renders", () => {
    const { result, rerender } = renderHook(() => usePlanListDialogs());
    const firstMeta = result.current.tableMeta;
    rerender();
    expect(result.current.tableMeta).toBe(firstMeta);
  });
});
