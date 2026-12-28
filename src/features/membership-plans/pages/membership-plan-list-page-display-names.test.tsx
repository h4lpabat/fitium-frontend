import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  createMembershipPlan,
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
const vipPlan = buildPlan({ id: "plan-vip", name: "Plan VIP" });
const crossFitPlan = buildPlan({ id: "plan-crossfit", name: "CrossFit", status: false });

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getMembershipPlans).mockResolvedValue([quarterlyPlan, vipPlan, crossFitPlan]);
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

describe("MembershipPlanList - display names", () => {
  it("shows single-case plan names in sentence case in the table and row actions", async () => {
    renderWithProviders(<MembershipPlanList />);

    const table = await screen.findByRole("table");
    expect(within(table).getByText("Plan trimestral")).toBeInTheDocument();
    expect(within(table).queryByText("PLAN TRIMESTRAL")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Editar Plan trimestral" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Más acciones para Plan trimestral" }),
    ).toBeInTheDocument();
  });

  it("keeps mixed-case names such as «Plan VIP» and «CrossFit» unchanged", async () => {
    renderWithProviders(<MembershipPlanList />);

    const table = await screen.findByRole("table");
    expect(within(table).getByText("Plan VIP")).toBeInTheDocument();
    expect(within(table).getByText("CrossFit")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Editar Plan VIP" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Más acciones para CrossFit" })).toBeInTheDocument();
  });

  it("shows the formatted name in the status toggle confirmation", async () => {
    const { user } = renderWithProviders(<MembershipPlanList />);

    await user.click(
      await screen.findByRole("button", { name: "Más acciones para Plan trimestral" }),
    );
    await user.click(await screen.findByRole("menuitem", { name: "Desactivar" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Desactivar plan" });

    expect(dialog).toHaveTextContent("¿Seguro que deseas desactivar el plan «Plan trimestral»?");
  });

  it("opens the edit dialog with the raw stored name in the input", async () => {
    const { user } = renderWithProviders(<MembershipPlanList />);

    await user.click(await screen.findByRole("button", { name: "Editar Plan trimestral" }));
    const dialog = await screen.findByRole("dialog", { name: "Editar plan" });

    expect(within(dialog).getByLabelText("Nombre del plan")).toHaveValue("PLAN TRIMESTRAL");
  });

  it("still detects a duplicate typed in a different case", async () => {
    const { user } = renderWithProviders(<MembershipPlanList />);
    const dialog = await openCreateDialog(user);

    await fillCreateForm(user, dialog, "plan trimestral");

    expect(await within(dialog).findByText("Ya existe un plan con este nombre.")).toBeInTheDocument();
    expect(createMembershipPlan).not.toHaveBeenCalled();
  });

});
