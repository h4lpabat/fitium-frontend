import { screen, waitFor, within } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  createMembershipPlan,
  editPlan,
  getMembershipPlans,
} from "@/features/membership-plans/api/membership-plan.api";
import { renderWithProviders } from "@/shared/test/render";

import type { MembershipPlan } from "../types/membership-plan";
import { MembershipPlanList } from "./membership-plan-list-page";

const { toast } = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}));

vi.mock(
  "@/features/membership-plans/api/membership-plan.api",
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import("@/features/membership-plans/api/membership-plan.api")
    >()),
    getMembershipPlans: vi.fn(),
    createMembershipPlan: vi.fn(),
    editPlan: vi.fn(),
    changeStatusPlan: vi.fn(),
  }),
);

vi.mock("sonner", async (importOriginal) => ({
  ...(await importOriginal<typeof import("sonner")>()),
  toast,
}));

type User = ReturnType<typeof renderWithProviders>["user"];

function buildPlan(overrides: Partial<MembershipPlan>): MembershipPlan {
  return {
    id: "plan-1",
    name: "Mensual",
    price: 50000,
    status: true,
    durationDays: 0,
    durationMonths: 1,
    ...overrides,
  };
}

const quarterlyPlan = buildPlan({
  id: "plan-quarterly",
  name: "PLAN TRIMESTRAL",
  durationMonths: 3,
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getMembershipPlans).mockResolvedValue([quarterlyPlan]);
});

async function openCreateDialog(user: User) {
  await user.click(await screen.findByRole("button", { name: "Nuevo plan" }));
  return screen.findByRole("dialog", { name: "Nuevo plan" });
}

async function fillCreateForm(user: User, dialog: HTMLElement, name: string) {
  await user.type(within(dialog).getByLabelText("Nombre del plan"), name);
  await user.type(within(dialog).getByLabelText("Precio del plan"), "90000");
  await user.type(within(dialog).getByLabelText("Duración"), "3");
  await user.click(within(dialog).getByRole("button", { name: "Crear plan" }));
}

describe("MembershipPlanList - display names in toasts", () => {
  it("sends the typed edit name and shows it formatted in the success toast", async () => {
    vi.mocked(editPlan).mockResolvedValue({ ...quarterlyPlan, name: "PLAN TRIMESTRAL PLUS" });
    const { user } = renderWithProviders(<MembershipPlanList />);

    await user.click(await screen.findByRole("button", { name: "Editar Plan trimestral" }));
    const dialog = await screen.findByRole("dialog", { name: "Editar plan" });
    await user.type(within(dialog).getByLabelText("Nombre del plan"), " PLUS");
    await user.click(within(dialog).getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() =>
      expect(editPlan).toHaveBeenCalledWith("plan-quarterly", "PLAN TRIMESTRAL PLUS", 50000),
    );
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Plan actualizado", {
        description: "Los cambios de «Plan trimestral plus» se guardaron.",
      }),
    );
  });

  it("sends the name exactly as typed and shows it formatted in the success toast", async () => {
    vi.mocked(createMembershipPlan).mockResolvedValue(
      buildPlan({ id: "plan-new", name: "PLAN SEMESTRAL", price: 90000, durationMonths: 3 }),
    );
    const { user } = renderWithProviders(<MembershipPlanList />);
    const dialog = await openCreateDialog(user);

    await fillCreateForm(user, dialog, "PLAN SEMESTRAL");

    await waitFor(() =>
      expect(createMembershipPlan).toHaveBeenCalledWith(
        expect.objectContaining({ name: "PLAN SEMESTRAL" }),
      ),
    );
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Plan creado", {
        description: "«Plan semestral» ya está disponible para vender.",
      }),
    );
  });

  it("names the plan in sentence case when a lost connection is checked and the plan was saved", async () => {
    const savedPlan = buildPlan({ id: "plan-new", name: "PLAN SEMESTRAL", price: 90000, durationMonths: 3 });
    vi.mocked(createMembershipPlan).mockRejectedValue(
      new AxiosError("Network Error", "ERR_NETWORK", {
        method: "post",
        url: "/membership-plans",
        headers: new AxiosHeaders(),
      }),
    );
    const { user } = renderWithProviders(<MembershipPlanList />);
    const dialog = await openCreateDialog(user);
    vi.mocked(getMembershipPlans)
      .mockResolvedValueOnce([quarterlyPlan])
      .mockResolvedValue([quarterlyPlan, savedPlan]);

    await fillCreateForm(user, dialog, "PLAN SEMESTRAL");

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Plan creado", {
        description: "Comprobamos que «Plan semestral» quedó guardado.",
      }),
    );
    expect(createMembershipPlan).toHaveBeenCalledTimes(1);
  });
});
