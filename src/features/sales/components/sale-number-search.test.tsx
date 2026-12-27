import { onlineManager } from "@tanstack/react-query";
import { act, screen } from "@testing-library/react";
import { Link, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/shared/test/render";

const { findSaleByNumber } = vi.hoisted(() => ({ findSaleByNumber: vi.fn() }));

vi.mock("../api/sale.api", async (importOriginal) => {
  const original = await importOriginal<typeof import("../api/sale.api")>();
  return { ...original, findSaleByNumber };
});

import { SaleNumberSearch } from "./sale-number-search";

function renderSearch() {
  return renderWithProviders(
    <Routes>
      <Route
        path="/ventas"
        element={
          <>
            <SaleNumberSearch />
            <Link to="/ventas/nueva">Nueva venta</Link>
          </>
        }
      />
      <Route path="/ventas/nueva" element={<h1>Nueva venta</h1>} />
      <Route path="/ventas/:id" element={<h1>Detalle de venta</h1>} />
    </Routes>,
    { route: "/ventas" },
  );
}

beforeEach(() => {
  findSaleByNumber.mockReset();
});

afterEach(() => {
  onlineManager.setOnline(true);
});

describe("SaleNumberSearch", () => {
  it("does not move a user who left before the answer arrived", async () => {
    let answerSearch: (sale: { id: string }) => void = () => {};
    findSaleByNumber.mockReturnValue(
      new Promise((resolve) => {
        answerSearch = resolve;
      }),
    );
    const { user } = renderSearch();

    await user.type(screen.getByRole("textbox"), "45{Enter}");
    await user.click(screen.getByRole("link", { name: "Nueva venta" }));
    await act(async () => {
      answerSearch({ id: "sale-1" });
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(screen.getByRole("heading", { name: "Nueva venta" })).toBeInTheDocument();
  });

  it("fails at once without connection instead of waiting forever", async () => {
    onlineManager.setOnline(false);
    findSaleByNumber.mockRejectedValue(new Error("Sin conexión"));
    const { user } = renderSearch();

    await user.type(screen.getByRole("textbox"), "45{Enter}");

    expect(await screen.findByText("Sin conexión")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Buscar venta" })).toBeInTheDocument();
  });
});
