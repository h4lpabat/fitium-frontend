import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { CashRegisterShiftTotals } from "@/features/cash-register/components/cash-register-shift-totals";
import type {
  CashRegisterMovement,
  CashRegisterShift,
} from "@/features/cash-register/types/cash-register.type";
import { renderWithProviders } from "@/shared/test/render";

const CASH_MOVEMENT: CashRegisterMovement = {
  id: "payment-1",
  kind: "CASH_SALE",
  saleId: "sale-1",
  saleNumber: 45,
  occurredAt: "2026-11-21T15:45:00.000Z",
  amount: 50_000,
  method: "CASH",
  isExcludedFromTotals: false,
};

const SHIFT: CashRegisterShift = {
  summary: {
    id: "register-1",
    status: "OPEN",
    openedAt: "2026-11-21T15:30:00.000Z",
    closedAt: null,
    registerNumber: 12,
    initialAmount: 150_000,
    paymentsByMethod: { CASH: 50_000, CARD: 20_000, TRANSFER: 0 },
    expectedCashNow: 200_000,
    expectedAmount: null,
    countedAmount: null,
    difference: null,
    salesCount: 2,
    cancelledSalesCount: 1,
    pendingBalanceTotal: 30_000,
  },
  movements: [
    CASH_MOVEMENT,
    { ...CASH_MOVEMENT, id: "payment-2", amount: 20_000, method: "CARD" },
    // Cancelled sale: never added up.
    { ...CASH_MOVEMENT, id: "payment-3", amount: 90_000, isExcludedFromTotals: true },
  ],
  areSalesComplete: true,
};

function getStatValue(label: string) {
  const card = screen.getByText(label).closest("div");

  if (!card) {
    throw new Error(`No stat card for ${label}`);
  }

  return within(card).getByText(/\$/);
}

describe("CashRegisterShiftTotals", () => {
  it("shows the backend summary figures in integer COP", () => {
    renderWithProviders(
      <CashRegisterShiftTotals shift={SHIFT} onReload={vi.fn()} isReloading={false} />,
    );

    expect(getStatValue("Monto inicial")).toHaveTextContent(/150\.000/);
    expect(getStatValue("Efectivo esperado")).toHaveTextContent(/200\.000/);
    expect(getStatValue("Cobrado en el turno")).toHaveTextContent(/70\.000/);
    expect(getStatValue("Saldo por cobrar")).toHaveTextContent(/30\.000/);
    expect(screen.getByText("2 ventas registradas · 1 anulada")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("flags movements that do not add up to the summary and keeps the summary figures", async () => {
    const onReload = vi.fn();
    const { user } = renderWithProviders(
      <CashRegisterShiftTotals
        shift={{ ...SHIFT, movements: [CASH_MOVEMENT] }}
        onReload={onReload}
        isReloading={false}
      />,
    );

    const notice = screen.getByRole("alert");
    expect(notice).toHaveTextContent(
      "Los movimientos no cuadran con el resumen de la caja",
    );
    expect(notice).toHaveTextContent(/movimientos suman \$\s?50\.000/);
    expect(notice).toHaveTextContent(/caja registra \$\s?70\.000/);
    expect(getStatValue("Cobrado en el turno")).toHaveTextContent(/70\.000/);

    await user.click(within(notice).getByRole("button", { name: /volver a cargar/i }));
    expect(onReload).toHaveBeenCalledTimes(1);
  });

  it("explains a mismatch by payment method when the grand totals agree", () => {
    renderWithProviders(
      <CashRegisterShiftTotals
        shift={{
          ...SHIFT,
          movements: [{ ...CASH_MOVEMENT, amount: 70_000 }],
        }}
        onReload={vi.fn()}
        isReloading={false}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      /no coinciden por método de pago/,
    );
  });

  it("offers a reload when a sale may be missing from the movements", async () => {
    const onReload = vi.fn();
    const { user } = renderWithProviders(
      <CashRegisterShiftTotals
        shift={{ ...SHIFT, areSalesComplete: false }}
        onReload={onReload}
        isReloading={false}
      />,
    );

    const notice = screen.getByRole("alert");
    expect(notice).toHaveTextContent(
      "Puede faltar alguna venta en los movimientos",
    );
    await user.click(within(notice).getByRole("button", { name: /volver a cargar/i }));
    expect(onReload).toHaveBeenCalledTimes(1);
  });

  it("disables the reload while it is in progress", () => {
    renderWithProviders(
      <CashRegisterShiftTotals
        shift={{ ...SHIFT, movements: [] }}
        onReload={vi.fn()}
        isReloading
      />,
    );

    expect(screen.getByRole("button", { name: /cargando/i })).toBeDisabled();
  });
});
