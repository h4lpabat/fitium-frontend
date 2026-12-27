import { screen, within } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { renderWithProviders } from "@/shared/test/render";
import { formatCurrency } from "@/shared/utils/format";

import { parseCreatedSaleResponse } from "../api/create-sale-response";
import { CREATED_SALE_ID, buildCreatedSalePayload } from "../test/create-sale-fixtures";
import { readSaleConfirmationState, type SaleConfirmationState } from "../utils/sale-confirmation";
import { SaleConfirmationPage } from "./sale-confirmation-page";

function money(amount: number) {
  return formatCurrency(amount).replace(/\s/g, " ");
}

const createdSale = parseCreatedSaleResponse(buildCreatedSalePayload());

function renderConfirmation(state: unknown, saleId = CREATED_SALE_ID) {
  return renderWithProviders(
    <Routes>
      <Route path="/ventas/:id/confirmacion" element={<SaleConfirmationPage />} />
      <Route path="/ventas/:id" element={<h1>Detalle de venta</h1>} />
    </Routes>,
    { route: { pathname: `/ventas/${saleId}/confirmacion`, state } as unknown as string },
  );
}

describe("SaleConfirmationPage", () => {
  it("confirms the sale just registered with its lines, total and membership", () => {
    const confirmation: SaleConfirmationState = { createdSale, expectedTotal: 86_000 };
    renderConfirmation(confirmation);

    expect(screen.getByRole("heading", { level: 1, name: "Venta registrada correctamente" })).toBeInTheDocument();
    expect(screen.getByText("V-000045")).toBeInTheDocument();
    const lines = screen.getByRole("list", { name: "Productos vendidos" });
    expect(within(lines).getByText("Agua")).toBeInTheDocument();
    expect(within(lines).getByText("Plan mensual")).toBeInTheDocument();
    expect(screen.getAllByText(money(86_000)).length).toBeGreaterThan(0);
    // endDate is exclusive: the last day with access is the day before.
    expect(screen.getByText("08 de enero de 2027")).toBeInTheDocument();
    expect(screen.queryByText(/distinto del que se mostró/)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Nueva venta" })).toHaveAttribute("href", "/ventas/nueva");
    expect(screen.getByRole("link", { name: "Ver la venta" })).toHaveAttribute("href", `/ventas/${CREATED_SALE_ID}`);
  });

  it("warns when the server registered a different total than the one shown when charging", () => {
    renderConfirmation({ createdSale, expectedTotal: 80_000 });

    expect(
      screen.getByText(
        `El servidor registró ${money(86_000)}, distinto del que se mostró al cobrar (${money(80_000)}). Cobra o devuelve la diferencia.`,
      ),
    ).toBeInTheDocument();
  });

  it("is the plain sale detail for an old link or a reload without the just-created sale", async () => {
    renderConfirmation(null);

    expect(await screen.findByRole("heading", { name: "Detalle de venta" })).toBeInTheDocument();
    expect(screen.queryByText("Venta registrada correctamente")).not.toBeInTheDocument();
  });

  it("does not confirm another sale's state", async () => {
    renderConfirmation({ createdSale, expectedTotal: 86_000 }, "another-sale");

    expect(await screen.findByRole("heading", { name: "Detalle de venta" })).toBeInTheDocument();
  });
});

describe("readSaleConfirmationState", () => {
  it("accepts only a well formed state of the same sale", () => {
    const confirmation = { createdSale, expectedTotal: 86_000 };

    expect(readSaleConfirmationState(confirmation, CREATED_SALE_ID)).toEqual(confirmation);
    expect(readSaleConfirmationState(confirmation, "other")).toBeNull();
    expect(readSaleConfirmationState({ createdSale: { id: CREATED_SALE_ID } }, CREATED_SALE_ID)).toBeNull();
    expect(readSaleConfirmationState(undefined, CREATED_SALE_ID)).toBeNull();
  });
});
