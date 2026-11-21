import { screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test/render";

import { MembershipPlanList } from "./membership-plan";

const { getMembershipPlans, changeStatusPlan, toast } = vi.hoisted(() => ({
  getMembershipPlans: vi.fn(),
  changeStatusPlan: vi.fn(),
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}));

vi.mock("@/api/membership-plan.api", () => ({
  getMembershipPlans,
  changeStatusPlan,
  editPlan: vi.fn(),
  getPlanErrorMessage: (_e: unknown, fallback: string) => fallback,
}));

vi.mock("sonner", async (importOriginal) => ({
  ...(await importOriginal<typeof import("sonner")>()),
  toast,
}));

const plan = {
  id: "plan-1",
  name: "Mensual",
  price: 50000,
  status: true,
  durationDays: 30,
  durationMonths: 1,
};

async function confirmDeactivation(
  user: ReturnType<typeof renderWithProviders>["user"],
) {
  await user.click(
    await screen.findByRole("button", { name: "Desactivar Mensual" }),
  );
  const dialog = await screen.findByRole("alertdialog");
  await user.click(screen.getByRole("button", { name: /^desactivar$/i }));
  return dialog;
}

describe("MembershipPlanList - cambio de estado seguro", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    changeStatusPlan.mockResolvedValue({ ...plan, status: false });
  });

  it("si el plan ya estaba desactivado no envía el cambio y avisa", async () => {
    getMembershipPlans
      .mockResolvedValueOnce([plan])
      .mockResolvedValue([{ ...plan, status: false }]);
    const { user } = renderWithProviders(<MembershipPlanList />);

    const dialog = await confirmDeactivation(user);

    await waitFor(() =>
      expect(toast.info).toHaveBeenCalledWith(
        "Este plan ya estaba desactivado",
        expect.anything(),
      ),
    );
    expect(changeStatusPlan).not.toHaveBeenCalled();
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
  });

  it("si el plan ya no existe no envía el cambio y avisa", async () => {
    getMembershipPlans.mockResolvedValueOnce([plan]).mockResolvedValue([]);
    const { user } = renderWithProviders(<MembershipPlanList />);

    await confirmDeactivation(user);

    await waitFor(() => expect(toast.warning).toHaveBeenCalled());
    expect(changeStatusPlan).not.toHaveBeenCalled();
  });

  it("si el estado coincide con lo que se ve, envía el cambio una vez", async () => {
    getMembershipPlans.mockResolvedValue([plan]);
    const { user } = renderWithProviders(<MembershipPlanList />);

    await confirmDeactivation(user);

    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    expect(changeStatusPlan).toHaveBeenCalledTimes(1);
    expect(changeStatusPlan).toHaveBeenCalledWith("plan-1");
    expect(getMembershipPlans.mock.calls.length).toBeGreaterThanOrEqual(2);
  });

  it("mientras la lista se recarga, la acción de cambiar estado está deshabilitada", async () => {
    getMembershipPlans.mockResolvedValue([plan]);
    const { queryClient } = renderWithProviders(<MembershipPlanList />);
    const button = await screen.findByRole("button", {
      name: "Desactivar Mensual",
    });
    expect(button).toBeEnabled();

    getMembershipPlans.mockReturnValue(new Promise(() => {}));
    void queryClient.invalidateQueries({ queryKey: ["plans"] });

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Desactivar Mensual" }),
      ).toBeDisabled(),
    );
  });
});
