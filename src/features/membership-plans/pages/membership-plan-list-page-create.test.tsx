import { screen, waitFor, within } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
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

const monthlyPlan: MembershipPlan = {
  id: "plan-1",
  name: "Mensual",
  price: 50000,
  status: true,
  durationDays: 0,
  durationMonths: 1,
};

const biweeklyPlan: MembershipPlan = {
  id: "plan-9",
  name: "Quincenal",
  price: 35000,
  status: true,
  durationDays: 15,
  durationMonths: 0,
};

const requestConfig = {
  method: "post",
  url: "/membership-plans",
  headers: new AxiosHeaders(),
};

function conflictError() {
  return new AxiosError("Conflict", "ERR_BAD_REQUEST", requestConfig, null, {
    status: 409,
    statusText: "Conflict",
    headers: {},
    config: requestConfig,
    data: { success: false, statusCode: 409, code: "DUPLICATE", message: "x" },
  });
}

async function openCreateDialog(user: User) {
  const trigger = await screen.findByRole("button", { name: "Nuevo plan" });
  await user.click(trigger);
  const dialog = await screen.findByRole("dialog", { name: "Nuevo plan" });
  return { trigger, dialog };
}

async function chooseUnit(user: User, dialog: HTMLElement, unit: string) {
  await user.click(
    within(dialog).getByRole("combobox", { name: "Unidad de duración" }),
  );
  await user.click(await screen.findByRole("option", { name: unit }));
}

async function fillBiweekly(user: User, dialog: HTMLElement) {
  await user.type(within(dialog).getByLabelText("Nombre del plan"), "Quincenal");
  await user.type(within(dialog).getByLabelText("Precio del plan"), "35000");
  await user.type(within(dialog).getByLabelText("Duración"), "15");
  await chooseUnit(user, dialog, "Días");
}

function submitButton(dialog: HTMLElement) {
  return within(dialog).getByRole("button", { name: /Crear plan|Creando plan/ });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getMembershipPlans).mockResolvedValue([monthlyPlan]);
});

describe("MembershipPlanList - nuevo plan", () => {
  it("opens the dialog from the header with the name focused and the fields labelled", async () => {
    const { user } = renderWithProviders(<MembershipPlanList />);
    const { dialog } = await openCreateDialog(user);

    expect(within(dialog).getByLabelText("Nombre del plan")).toHaveFocus();
    expect(within(dialog).getByLabelText("Precio del plan")).toBeInTheDocument();
    expect(within(dialog).getByLabelText("Duración")).toBeInTheDocument();
    expect(
      within(dialog).getByRole("combobox", { name: "Unidad de duración" }),
    ).toHaveTextContent("Meses");
    expect(submitButton(dialog)).toHaveTextContent("Crear plan");
  });

  it("the empty state offers «Crea tu primer plan», which opens the same dialog", async () => {
    vi.mocked(getMembershipPlans).mockResolvedValue([]);
    const { user } = renderWithProviders(<MembershipPlanList />);

    await user.click(
      await screen.findByRole("button", { name: "Crea tu primer plan" }),
    );

    expect(
      await screen.findByRole("dialog", { name: "Nuevo plan" }),
    ).toBeInTheDocument();
  });

  it("validates each field when leaving it and clears the error as soon as it is fixed", async () => {
    const { user } = renderWithProviders(<MembershipPlanList />);
    const { dialog } = await openCreateDialog(user);
    const nameInput = within(dialog).getByLabelText("Nombre del plan");

    await user.tab();
    expect(
      await within(dialog).findByText("El nombre del plan es obligatorio."),
    ).toBeInTheDocument();
    expect(nameInput).toHaveAttribute("aria-invalid", "true");
    expect(nameInput).toHaveAccessibleDescription(
      "El nombre del plan es obligatorio.",
    );

    await user.type(nameInput, "Plan <VIP>");
    expect(
      await within(dialog).findByText(
        "El nombre del plan contiene caracteres no permitidos.",
      ),
    ).toBeInTheDocument();
    await user.clear(nameInput);
    await user.type(nameInput, "Plan VIP");
    await waitFor(() =>
      expect(nameInput).not.toHaveAttribute("aria-invalid"),
    );

    const priceInput = within(dialog).getByLabelText("Precio del plan");
    await user.type(priceInput, "2000");
    await user.tab();
    expect(
      await within(dialog).findByText("El precio mínimo es 3.000."),
    ).toBeInTheDocument();

    const durationInput = within(dialog).getByLabelText("Duración");
    await user.type(durationInput, "13");
    await user.tab();
    expect(
      await within(dialog).findByText(
        "La duración en meses no puede superar 12.",
      ),
    ).toBeInTheDocument();

    await chooseUnit(user, dialog, "Días");
    await waitFor(() =>
      expect(
        within(dialog).queryByText("La duración en meses no puede superar 12."),
      ).not.toBeInTheDocument(),
    );
    expect(createMembershipPlan).not.toHaveBeenCalled();
  });

  it("formats the price as pesos (preview while typing, thousands on leaving)", async () => {
    const { user } = renderWithProviders(<MembershipPlanList />);
    const { dialog } = await openCreateDialog(user);
    const priceInput = within(dialog).getByLabelText("Precio del plan");

    await user.type(priceInput, "35000");
    expect(priceInput).toHaveAccessibleDescription(/\$\s?35\.000/);

    await user.tab();
    expect(priceInput).toHaveValue("35.000");
  });

  it("creates the plan, toasts «Plan creado», closes, refreshes the list and returns focus to «Nuevo plan»", async () => {
    vi.mocked(createMembershipPlan).mockResolvedValue(biweeklyPlan);
    const { user } = renderWithProviders(<MembershipPlanList />);
    const { trigger, dialog } = await openCreateDialog(user);
    await fillBiweekly(user, dialog);

    vi.mocked(getMembershipPlans).mockResolvedValue([monthlyPlan, biweeklyPlan]);
    await user.click(submitButton(dialog));

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(createMembershipPlan).toHaveBeenCalledWith({
      name: "Quincenal",
      price: 35000,
      durationDays: 15,
    });
    expect(toast.success).toHaveBeenCalledWith("Plan creado", {
      description: "«Quincenal» ya está disponible para vender.",
    });
    expect(
      await screen.findByRole("row", { name: /Quincenal/ }),
    ).toBeInTheDocument();
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("disables the submit with progress while saving and never sends twice", async () => {
    vi.mocked(createMembershipPlan).mockReturnValue(new Promise(() => {}));
    const { user } = renderWithProviders(<MembershipPlanList />);
    const { dialog } = await openCreateDialog(user);
    await fillBiweekly(user, dialog);

    await user.click(submitButton(dialog));
    const pendingButton = await within(dialog).findByRole("button", {
      name: "Creando plan…",
    });
    expect(pendingButton).toHaveAttribute("aria-disabled", "true");

    await user.click(pendingButton);
    await user.keyboard("{Enter}");

    expect(createMembershipPlan).toHaveBeenCalledTimes(1);
  });

  it("blocks a name that already exists and shows it next to the name field", async () => {
    const { user } = renderWithProviders(<MembershipPlanList />);
    const { dialog } = await openCreateDialog(user);
    await fillBiweekly(user, dialog);
    const nameInput = within(dialog).getByLabelText("Nombre del plan");
    await user.clear(nameInput);
    await user.type(nameInput, "mensual");

    await user.click(submitButton(dialog));

    expect(
      await within(dialog).findByText("Ya existe un plan con este nombre."),
    ).toBeInTheDocument();
    expect(nameInput).toHaveAccessibleDescription(
      "Ya existe un plan con este nombre.",
    );
    expect(createMembershipPlan).not.toHaveBeenCalled();
  });

  it("shows a 409 from the server next to the name field and keeps the dialog open", async () => {
    vi.mocked(createMembershipPlan).mockRejectedValue(conflictError());
    const { user } = renderWithProviders(<MembershipPlanList />);
    const { dialog } = await openCreateDialog(user);
    await fillBiweekly(user, dialog);

    await user.click(submitButton(dialog));

    const nameInput = within(dialog).getByLabelText("Nombre del plan");
    await waitFor(() =>
      expect(nameInput).toHaveAccessibleDescription(
        "Ya existe un plan con este nombre.",
      ),
    );
    expect(nameInput).toHaveFocus();
    expect(
      within(dialog).queryByText("No pudimos crear el plan"),
    ).not.toBeInTheDocument();
    expect(dialog).toBeInTheDocument();
  });

  it("after a lost connection checks the list and explains that the plan was not saved", async () => {
    vi.mocked(createMembershipPlan).mockRejectedValue(
      new AxiosError("Network Error", "ERR_NETWORK", requestConfig),
    );
    const { user } = renderWithProviders(<MembershipPlanList />);
    const { dialog } = await openCreateDialog(user);
    await fillBiweekly(user, dialog);

    await user.click(submitButton(dialog));

    expect(
      await within(dialog).findByText("No pudimos crear el plan"),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        "Comprobamos que el plan no se guardó. Revisa tu conexión e inténtalo de nuevo.",
      ),
    ).toBeInTheDocument();
    expect(submitButton(dialog)).toHaveTextContent("Crear plan");
    expect(dialog).toBeInTheDocument();
  });

  it("Escape closes the dialog and focus returns to the trigger", async () => {
    const { user } = renderWithProviders(<MembershipPlanList />);
    const { trigger, dialog } = await openCreateDialog(user);

    await user.keyboard("{Escape}");

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("keeps the keyboard focus inside the dialog while it is open", async () => {
    const { user } = renderWithProviders(<MembershipPlanList />);
    const { dialog } = await openCreateDialog(user);

    for (let step = 0; step < 10; step += 1) {
      await user.tab();
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
    }
  });
});
