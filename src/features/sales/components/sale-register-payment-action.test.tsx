import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/shared/test/render";

import { SaleRegisterPaymentAction } from "./sale-register-payment-action";

const { getOpenCashRegister } = vi.hoisted(() => ({
  getOpenCashRegister: vi.fn(),
}));

vi.mock("@/features/cash-register/api/cash-register.api", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("@/features/cash-register/api/cash-register.api")
  >()),
  getOpenCashRegister,
}));

const payableSale = {
  id: "sale-1",
  paymentType: "INSTALLMENTS",
  status: "PENDING",
  pendingBalance: 50_000,
} as const;

beforeEach(() => {
  vi.clearAllMocks();
});

describe("SaleRegisterPaymentAction - register check failed", () => {
  it("shows its own retry when nothing else in the header offers one", async () => {
    getOpenCashRegister.mockRejectedValueOnce(new Error("offline"));
    getOpenCashRegister.mockResolvedValue({
      id: "cash-9",
      registerNumber: 12,
      initialAmount: 100_000,
      openedAt: "2026-12-08T13:00:00.000Z",
    });
    const { user } = renderWithProviders(
      <SaleRegisterPaymentAction
        sale={payableSale}
        hasRegisterCheckRetryNearby={false}
      />,
    );

    expect(
      await screen.findByText("No pudimos comprobar si se puede registrar un abono."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Comprobar de nuevo" }));

    expect(
      await screen.findByRole("link", { name: "Registrar abono" }),
    ).toHaveAttribute("href", "/ventas/sale-1/abono");
  });

  it("does not repeat the retry when the header already shows one", async () => {
    getOpenCashRegister.mockRejectedValue(new Error("offline"));

    renderWithProviders(
      <SaleRegisterPaymentAction sale={payableSale} hasRegisterCheckRetryNearby />,
    );

    // Wait until the check has failed (the placeholder goes away).
    await screen.findByRole("status", {
      name: "Comprobando si se puede registrar un abono",
    });
    await vi.waitFor(() =>
      expect(
        screen.queryByRole("status", {
          name: "Comprobando si se puede registrar un abono",
        }),
      ).not.toBeInTheDocument(),
    );
    expect(
      screen.queryByRole("button", { name: "Comprobar de nuevo" }),
    ).not.toBeInTheDocument();
  });
});
