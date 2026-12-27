import { screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/shared/test/render";
import type { InventoryMovementSummary } from "@/features/inventory/types/inventory.type";

import { InventoryMovements } from "./inventory-movements-page";

const { getInventoryMovements, getProducts } = vi.hoisted(() => ({
  getInventoryMovements: vi.fn(),
  getProducts: vi.fn(),
}));

vi.mock("@/features/inventory/api/inventory.api", () => ({
  getInventoryMovements,
  getInventoryErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

vi.mock("@/features/products/api/product.api", () => ({
  getProducts,
}));

const shoutedWhey = {
  id: "prod-whey",
  name: "PROTEÍNA WHEY",
  price: 120000,
  stock: 10,
  isActive: true,
  category: { id: "cat-supplements", name: "SUPLEMENTOS" },
};
const crossFitRope = {
  id: "prod-rope",
  name: "Cuerda CrossFit",
  price: 45000,
  stock: 3,
  isActive: true,
  category: { id: "cat-gear", name: "Accesorios" },
};

const movements: InventoryMovementSummary[] = [
  { id: "mov-1", productId: "prod-whey", quantity: 5, type: "IN", createdAt: "2026-03-12T10:00:00.000Z" },
  { id: "mov-2", productId: "prod-rope", quantity: -2, type: "SALE", createdAt: "2026-03-13T10:00:00.000Z" },
  { id: "mov-3", productId: "prod-whey", quantity: -1, type: "ADJUSTMENT", createdAt: "2026-03-14T10:00:00.000Z" },
  { id: "mov-4", productId: "prod-rope", quantity: 2, type: "CANCELLATION", createdAt: "2026-03-15T10:00:00.000Z" },
];

beforeEach(() => {
  vi.clearAllMocks();
  getProducts.mockResolvedValue([shoutedWhey, crossFitRope]);
  getInventoryMovements.mockResolvedValue(movements);
});

describe("InventoryMovements - display names", () => {
  it("shows single-case product names in sentence case and keeps mixed case unchanged", async () => {
    renderWithProviders(<InventoryMovements />);

    const table = await screen.findByRole("table");
    await waitFor(() =>
      expect(within(table).getAllByText("Proteína whey")).toHaveLength(2),
    );
    expect(within(table).queryByText("PROTEÍNA WHEY")).not.toBeInTheDocument();
    expect(within(table).getAllByText("Cuerda CrossFit")).toHaveLength(2);
  });

  it("shows movement types as Spanish labels, never raw codes", async () => {
    renderWithProviders(<InventoryMovements />);

    const table = await screen.findByRole("table");
    for (const label of ["Entrada", "Venta", "Ajuste", "Cancelación"]) {
      // Badge of the column and second line of the phone row.
      expect(within(table).getByText(label)).toBeInTheDocument();
      expect(within(table).getByText(new RegExp(`^${label} · `))).toBeInTheDocument();
    }
    for (const code of ["IN", "SALE", "ADJUSTMENT", "CANCELLATION"]) {
      expect(within(table).queryByText(code)).not.toBeInTheDocument();
    }
  });

  it("shows formatted names in the product filter and still filters by id", async () => {
    const { user } = renderWithProviders(<InventoryMovements />);

    const productFilter = await screen.findByRole("combobox", {
      name: "Filtrar por producto",
    });
    await waitFor(() => expect(productFilter).toBeEnabled());
    await user.click(productFilter);
    await user.click(await screen.findByRole("option", { name: "Proteína whey" }));

    await waitFor(() =>
      expect(getInventoryMovements).toHaveBeenLastCalledWith(
        expect.objectContaining({ productId: "prod-whey" }),
      ),
    );
    expect(productFilter).toHaveTextContent("Proteína whey");
  });
});
