import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CashRegisterMovementsTable } from "@/features/cash-register/components/cash-register-movements-table";
import type { CashRegisterMovement } from "@/features/cash-register/types/cash-register.type";
import { renderWithProviders } from "@/shared/test/render";

const COUNTED_MOVEMENT: CashRegisterMovement = {
  id: "payment-1",
  kind: "CASH_SALE",
  saleId: "abcdef12-0000-4000-8000-000000000001",
  saleNumber: 45,
  occurredAt: "2026-11-21T15:45:00.000Z",
  amount: 50_000,
  method: "CASH",
  isExcludedFromTotals: false,
};

const EXCLUDED_MOVEMENT: CashRegisterMovement = {
  id: "payment-2",
  kind: "INSTALLMENT_PAYMENT",
  saleId: "99999999-0000-4000-8000-000000000002",
  saleNumber: 45,
  occurredAt: "2026-11-21T15:30:00.000Z",
  amount: 70_000,
  method: "TRANSFER",
  isExcludedFromTotals: true,
};

describe("CashRegisterMovementsTable", () => {
  it("lists each movement in an accessible table with a link to its sale", () => {
    renderWithProviders(
      <CashRegisterMovementsTable movements={[COUNTED_MOVEMENT]} />,
    );

    const table = screen.getByRole("table", { name: "Movimientos del turno" });
    for (const header of ["Fecha y hora", "Movimiento", "Venta", "Método", "Monto"]) {
      expect(
        within(table).getByRole("columnheader", { name: new RegExp(header) }),
      ).toBeInTheDocument();
    }
    expect(within(table).getByText("Contado")).toBeInTheDocument();
    expect(within(table).getByText("Efectivo")).toBeInTheDocument();
    expect(within(table).getByText(/50\.000/)).toHaveClass("tabular-nums");
    expect(
      within(table).getByRole("link", { name: "Ver venta V-000045" }),
    ).toHaveAttribute("href", `/ventas/${COUNTED_MOVEMENT.saleId}`);
  });

  it("marks a payment of a cancelled sale as not counted", () => {
    renderWithProviders(
      <CashRegisterMovementsTable movements={[EXCLUDED_MOVEMENT]} />,
    );

    const table = screen.getByRole("table", { name: "Movimientos del turno" });
    expect(within(table).getByText("Venta anulada · no suma")).toBeInTheDocument();
    expect(
      screen.getByText(/Los pagos de ventas anuladas se muestran pero no suman/),
    ).toBeInTheDocument();
  });

  it.each(["45", "V-45", "V-000045"])("finds a sale by typing «%s»", async (text) => {
    const { user } = renderWithProviders(
      <CashRegisterMovementsTable
        movements={[COUNTED_MOVEMENT, { ...EXCLUDED_MOVEMENT, saleNumber: 78 }]}
      />,
    );

    await user.type(screen.getByRole("textbox"), text);

    expect(
      await screen.findByRole("link", { name: "Ver venta V-000045" }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(
        screen.queryByRole("link", { name: "Ver venta V-000078" }),
      ).not.toBeInTheDocument(),
    );
  });

  it("shows an empty state with a way to register the first sale", () => {
    renderWithProviders(<CashRegisterMovementsTable movements={[]} />);

    // Visible title + the table status region announcing it.
    expect(
      screen.getAllByText("Aún no hay movimientos en este turno"),
    ).toHaveLength(2);
    expect(
      screen.getByText(/aparecerán aquí en cuanto se registren/),
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /registrar venta/i })).toHaveAttribute(
      "href",
      "/ventas/nueva",
    );
  });
});
