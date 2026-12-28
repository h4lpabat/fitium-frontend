import { act, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/shared/test/render";

import { MembershipPlanList } from "./membership-plan-list-page";

const { getMembershipPlans, changeStatusPlan, toast } = vi.hoisted(() => ({
  getMembershipPlans: vi.fn(),
  changeStatusPlan: vi.fn(),
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}));

vi.mock("@/features/membership-plans/api/membership-plan.api", () => ({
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

type User = ReturnType<typeof renderWithProviders>["user"];

/** Picks an option of the row menu; returns the button that opened it. */
async function chooseRowAction(user: User, name: string, action: string) {
  const menuButton = await screen.findByRole("button", {
    name: `Más acciones para ${name}`,
  });
  await user.click(menuButton);
  await user.click(await screen.findByRole("menuitem", { name: action }));
  return menuButton;
}

async function confirmDeactivation(user: User) {
  await chooseRowAction(user, "Mensual", "Desactivar");
  const dialog = await screen.findByRole("alertdialog");
  await user.click(screen.getByRole("button", { name: /^desactivar$/i }));
  return dialog;
}

describe("MembershipPlanList - activar", () => {
  it("activa un plan inactivo tras confirmar y devuelve el foco a la fila", async () => {
    const inactive = { ...plan, id: "plan-2", name: "Anual", status: false };
    getMembershipPlans.mockResolvedValue([plan, inactive]);
    changeStatusPlan.mockResolvedValue({ ...inactive, status: true });
    const { user } = renderWithProviders(<MembershipPlanList />);

    const button = await chooseRowAction(user, "Anual", "Activar");
    const dialog = await screen.findByRole("alertdialog", {
      name: "Activar plan",
    });
    expect(dialog).toHaveTextContent("¿Seguro que deseas activar el plan «Anual»?");
    await user.click(within(dialog).getByRole("button", { name: /^activar$/i }));

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(changeStatusPlan).toHaveBeenCalledWith("plan-2");
    expect(toast.success).toHaveBeenCalledWith("Plan activado", expect.anything());
    await waitFor(() => expect(button).toHaveFocus());
  });
});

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
    // No afirma quién lo cambió (puede haber sido el propio usuario).
    expect(toast.info.mock.calls[0][1].description).not.toMatch(/alguien/i);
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

  it("mientras la lista se recarga, el botón de cambiar estado sigue habilitado (la pre-lectura protege)", async () => {
    getMembershipPlans.mockResolvedValue([plan]);
    const { user, queryClient } = renderWithProviders(<MembershipPlanList />);
    await screen.findByRole("table");

    getMembershipPlans.mockReturnValue(new Promise(() => {}));
    void queryClient.invalidateQueries({ queryKey: ["plans"] });

    await waitFor(() => expect(getMembershipPlans).toHaveBeenCalledTimes(2));
    await user.click(
      screen.getByRole("button", { name: "Más acciones para Mensual" }),
    );
    expect(screen.getByRole("menuitem", { name: "Desactivar" })).not.toHaveAttribute(
      "aria-disabled",
    );
  });

  it("tras confirmar con éxito, el foco vuelve al botón de la fila aunque la lista siga recargando", async () => {
    getMembershipPlans.mockResolvedValue([plan]);
    const { user } = renderWithProviders(<MembershipPlanList />);
    const button = await screen.findByRole("button", {
      name: "Más acciones para Mensual",
    });
    // 1.ª lectura (pre-lectura) responde; la recarga posterior queda pendiente.
    getMembershipPlans
      .mockResolvedValueOnce([plan])
      .mockReturnValue(new Promise(() => {}));

    const dialog = await confirmDeactivation(user);

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    await waitFor(() => expect(button).toHaveFocus());
    expect(document.body).not.toHaveFocus();
  });

  it("si la pre-lectura falla, no envía el cambio, muestra el error y el diálogo permite reintentar", async () => {
    getMembershipPlans.mockResolvedValueOnce([plan]);
    getMembershipPlans.mockRejectedValueOnce(new Error("red caída"));
    getMembershipPlans.mockResolvedValue([plan]);
    const { user } = renderWithProviders(<MembershipPlanList />);

    const dialog = await confirmDeactivation(user);

    expect(
      await screen.findByText("No pudimos cambiar el estado"),
    ).toBeInTheDocument();
    expect(changeStatusPlan).not.toHaveBeenCalled();
    expect(dialog).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeEnabled();
    // La lista no se contamina con el error de la pre-lectura.
    expect(
      screen.getByRole("button", { name: "Más acciones para Mensual", hidden: true }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^desactivar$/i }));
    await waitFor(() => expect(changeStatusPlan).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
  });

  it("si la pre-lectura falla, el usuario puede cancelar y el foco vuelve al botón", async () => {
    getMembershipPlans.mockResolvedValueOnce([plan]);
    getMembershipPlans.mockRejectedValue(new Error("red caída"));
    const { user } = renderWithProviders(<MembershipPlanList />);
    const button = await screen.findByRole("button", {
      name: "Más acciones para Mensual",
    });

    const dialog = await confirmDeactivation(user);
    await screen.findByText("No pudimos cambiar el estado");
    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    await waitFor(() => expect(button).toHaveFocus());
    expect(changeStatusPlan).not.toHaveBeenCalled();
  });
});

describe("MembershipPlanList - status change with a filter", () => {
  it("moves the focus to the list when the reload removes the row from the filter", async () => {
    vi.clearAllMocks();
    const other = { ...plan, id: "plan-2", name: "Trimestral" };
    let finishReload = (_plans: (typeof plan)[]) => {};
    getMembershipPlans
      .mockResolvedValueOnce([plan, other])
      .mockResolvedValueOnce([plan, other])
      .mockReturnValue(new Promise((resolve) => { finishReload = resolve; }));
    changeStatusPlan.mockResolvedValue({ ...plan, status: false });
    const { user } = renderWithProviders(<MembershipPlanList />);
    await user.click(await screen.findByRole("button", { name: "Activos 2" }));

    await confirmDeactivation(user);
    const menuButton = await screen.findByRole("button", {
      name: "Más acciones para Mensual",
    });
    await waitFor(() => expect(menuButton).toHaveFocus());
    await act(async () => finishReload([{ ...plan, status: false }, other]));

    await waitFor(() => expect(menuButton).not.toBeInTheDocument());
    expect(screen.getByRole("heading", { name: "Listado de planes" })).toHaveFocus();
  });
});

describe("MembershipPlanList - textos nuevos del cambio de estado", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    changeStatusPlan.mockResolvedValue({ ...plan, status: false });
  });

  it("desactivar: descripción y aviso de éxito sin erratas", async () => {
    getMembershipPlans.mockResolvedValue([plan]);
    const { user } = renderWithProviders(<MembershipPlanList />);

    await chooseRowAction(user, "Mensual", "Desactivar");
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent(
      "Dejará de aparecer al vender. Las membresías asociadas se conservan.",
    );
    await user.click(
      within(dialog).getByRole("button", { name: /^desactivar$/i }),
    );

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Plan desactivado", {
        description: "El plan dejó de estar disponible para crear membresías.",
      }),
    );
  });

  it("activar: descripción y aviso de éxito sin erratas", async () => {
    const inactive = { ...plan, status: false };
    getMembershipPlans.mockResolvedValue([inactive]);
    changeStatusPlan.mockResolvedValue(plan);
    const { user } = renderWithProviders(<MembershipPlanList />);

    await chooseRowAction(user, "Mensual", "Activar");
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent(
      "Volverá a estar disponible para crear membresías.",
    );
    await user.click(within(dialog).getByRole("button", { name: /^activar$/i }));

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Plan activado", {
        description: "El plan volvió a estar disponible para crear membresías.",
      }),
    );
  });

  it("si ya estaba activo, el aviso neutro lo dice sin atribuirlo a nadie", async () => {
    const inactive = { ...plan, status: false };
    getMembershipPlans
      .mockResolvedValueOnce([inactive])
      .mockResolvedValue([plan]);
    const { user } = renderWithProviders(<MembershipPlanList />);

    await chooseRowAction(user, "Mensual", "Activar");
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: /^activar$/i }));

    await waitFor(() =>
      expect(toast.info).toHaveBeenCalledWith(
        "Este plan ya estaba activo",
        expect.anything(),
      ),
    );
    expect(changeStatusPlan).not.toHaveBeenCalled();
  });

  it("si cambiar el estado falla, el error se ve solo dentro del diálogo", async () => {
    getMembershipPlans
      .mockResolvedValueOnce([plan])
      .mockRejectedValue(new Error("red caída"));
    const { user } = renderWithProviders(<MembershipPlanList />);

    const dialog = await confirmDeactivation(user);

    expect(
      await within(dialog).findByText("No pudimos cambiar el estado"),
    ).toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
  });
});
