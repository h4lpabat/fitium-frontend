import { screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { editPlan, getMembershipPlans } from "@/api/membership-plan.api";
import { renderWithProviders } from "@/test/render";

import { MembershipPlanList } from "./membership-plan";

vi.mock("@/api/membership-plan.api", () => ({
  getMembershipPlans: vi.fn(),
  editPlan: vi.fn(),
  changeStatusPlan: vi.fn(),
  getPlanErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

const plan = {
  id: "plan-1",
  name: "Mensual",
  price: 50000,
  status: true,
  durationDays: 30,
  durationMonths: 1,
};

async function openEditDialog() {
  const view = renderWithProviders(<MembershipPlanList />);
  await view.user.click(
    await screen.findByRole("button", { name: "Editar Mensual" }),
  );
  const priceInput = await screen.findByLabelText("Precio del plan");
  return { ...view, priceInput };
}

describe("PlanEditDialog (editar precio del plan)", () => {
  beforeEach(() => {
    vi.mocked(getMembershipPlans).mockResolvedValue([plan]);
    vi.mocked(editPlan).mockResolvedValue({ ...plan, price: 45000 });
  });

  it("guarda un precio nuevo enviándolo como número entero", async () => {
    const { user, priceInput } = await openEditDialog();

    await user.clear(priceInput);
    await user.type(priceInput, "45000");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(editPlan).toHaveBeenCalledTimes(1));
    expect(editPlan).toHaveBeenCalledWith("plan-1", "Mensual", 45000);
    expect(screen.queryByText("Ingresa un precio válido.")).toBeNull();
  });

  it("muestra el precio actual del plan al abrir", async () => {
    const { priceInput } = await openEditDialog();

    expect(priceInput).toHaveValue("50.000");
  });

  it("con el precio vacío muestra error y no guarda", async () => {
    const { user, priceInput } = await openEditDialog();

    await user.clear(priceInput);
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(await screen.findByText("Ingresa el precio.")).toBeInTheDocument();
    expect(editPlan).not.toHaveBeenCalled();
  });

  it("con precio cero muestra error y no guarda", async () => {
    const { user, priceInput } = await openEditDialog();

    await user.clear(priceInput);
    await user.type(priceInput, "0");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(
      await screen.findByText("El precio debe ser mayor que cero."),
    ).toBeInTheDocument();
    expect(editPlan).not.toHaveBeenCalled();
  });

  it("el precio apunta con aria-describedby a su propio error", async () => {
    const { user, priceInput } = await openEditDialog();

    await user.clear(priceInput);
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    const error = await screen.findByText("Ingresa el precio.");
    expect(error).toHaveAttribute("id", "plan-edit-price-error");
    expect(priceInput).toHaveAttribute(
      "aria-describedby",
      "plan-edit-price-error",
    );
    expect(priceInput).toHaveAttribute("aria-invalid", "true");
  });

  it("sin errores el precio no tiene aria-describedby y el foco inicial es el nombre", async () => {
    const { priceInput } = await openEditDialog();

    expect(priceInput).not.toHaveAttribute("aria-describedby");
    expect(screen.getByLabelText("Nombre del plan")).toHaveFocus();
  });

  it.each([["45.00"], ["4500,50"], ["1.500,000"], ["1.500.00"]])(
    "con el precio %s no guarda y pide pesos enteros",
    async (text) => {
      const { user, priceInput } = await openEditDialog();

      await user.clear(priceInput);
      await user.type(priceInput, text);
      await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

      expect(
        await screen.findByText(
          "Escribe un precio válido en pesos enteros, sin centavos.",
        ),
      ).toBeInTheDocument();
      expect(screen.queryByText("Ingresa el precio.")).toBeNull();
      expect(priceInput).toHaveValue(text);
      expect(editPlan).not.toHaveBeenCalled();
    },
  );
});
