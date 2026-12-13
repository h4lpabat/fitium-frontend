import { screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/shared/test/render";

import { Products } from "./products-page";

const {
  getProducts,
  createProduct,
  updateProduct,
  getCategories,
  createInventoryAdjustment,
  createInventoryEntry,
  toast,
} = vi.hoisted(() => ({
  getProducts: vi.fn(),
  createProduct: vi.fn(),
  updateProduct: vi.fn(),
  getCategories: vi.fn(),
  createInventoryAdjustment: vi.fn(),
  createInventoryEntry: vi.fn(),
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}));

vi.mock("@/features/products/api/product.api", () => ({
  getProducts,
  getProductById: vi.fn(),
  createProduct,
  updateProduct,
  changeProductStatus: vi.fn(),
  getProductErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

vi.mock("@/features/categories/api/category.api", () => ({
  getCategories,
}));

vi.mock("@/features/inventory/api/inventory.api", () => ({
  createInventoryAdjustment,
  createInventoryEntry,
  getInventoryErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

vi.mock("sonner", async (importOriginal) => ({
  ...(await importOriginal<typeof import("sonner")>()),
  toast,
}));

type User = ReturnType<typeof renderWithProviders>["user"];

const shoutedWhey = {
  id: "prod-whey",
  name: "PROTEÍNA WHEY",
  price: 120000,
  stock: 10,
  isActive: true,
  category: { id: "cat-supplements", name: "SUPLEMENTOS" },
};

beforeEach(() => {
  vi.clearAllMocks();
  getProducts.mockResolvedValue([shoutedWhey]);
  getCategories.mockResolvedValue([
    { id: "cat-supplements", name: "SUPLEMENTOS", status: true },
  ]);
});

async function openRowAction(user: User, action: RegExp) {
  await user.click(
    await screen.findByRole("button", { name: "Acciones para Proteína whey" }),
  );
  await user.click(await screen.findByRole("menuitem", { name: action }));
}

describe("Products - display names in toasts", () => {
  it("sends the typed name on create and shows it formatted in the toast", async () => {
    createProduct.mockResolvedValue({});
    const { user } = renderWithProviders(<Products />);

    await user.click(await screen.findByRole("button", { name: /nuevo producto/i }));
    const dialog = await screen.findByRole("dialog", { name: /nuevo producto/i });
    await user.click(within(dialog).getByRole("combobox"));
    await user.click(await screen.findByRole("option", { name: "Suplementos" }));
    await user.type(within(dialog).getByLabelText(/nombre del producto/i), "CREATINA PURA");
    await user.type(within(dialog).getByLabelText(/precio unitario/i), "35000");
    await user.click(within(dialog).getByRole("button", { name: /guardar producto/i }));

    await waitFor(() =>
      expect(createProduct).toHaveBeenCalledWith(
        expect.objectContaining({ categoryId: "cat-supplements", name: "CREATINA PURA" }),
      ),
    );
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Producto creado", {
        description: "«Creatina pura» se agregó al inventario.",
      }),
    );
  });

  it("sends the typed name on edit and shows it formatted in the toast", async () => {
    updateProduct.mockResolvedValue({});
    const { user } = renderWithProviders(<Products />);

    await openRowAction(user, /editar producto/i);
    const dialog = await screen.findByRole("dialog", { name: /editar producto/i });
    await user.click(within(dialog).getByRole("button", { name: /guardar cambios/i }));

    await waitFor(() =>
      expect(updateProduct).toHaveBeenCalledWith("prod-whey", {
        categoryId: "cat-supplements",
        name: "PROTEÍNA WHEY",
        price: 120000,
      }),
    );
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Producto actualizado", {
        description: "Los cambios de «Proteína whey» se guardaron correctamente.",
      }),
    );
  });

  it("names the formatted product in the entry toast and sends only ids and quantity", async () => {
    createInventoryEntry.mockResolvedValue({});
    const { user } = renderWithProviders(<Products />);

    await openRowAction(user, /registrar entrada/i);
    const dialog = await screen.findByRole("dialog", { name: /registrar entrada/i });
    const units = within(dialog).getByLabelText(/unidades a ingresar/i);
    await user.clear(units);
    await user.type(units, "3");
    await user.click(within(dialog).getByRole("button", { name: /registrar entrada/i }));

    await waitFor(() =>
      expect(createInventoryEntry).toHaveBeenCalledWith({
        productId: "prod-whey",
        quantity: 3,
      }),
    );
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Entrada registrada", {
        description: "Se agregaron 3 unidades a «Proteína whey».",
      }),
    );
  });

  it("names the formatted product in the adjustment toast and sends only ids and stock", async () => {
    createInventoryAdjustment.mockResolvedValue({});
    const { user } = renderWithProviders(<Products />);

    await openRowAction(user, /ajustar inventario/i);
    const dialog = await screen.findByRole("dialog", { name: /ajustar inventario/i });
    const quantity = within(dialog).getByLabelText(/nuevo stock/i);
    await user.clear(quantity);
    await user.type(quantity, "4");
    await user.click(within(dialog).getByRole("button", { name: /guardar ajuste/i }));

    await waitFor(() =>
      expect(createInventoryAdjustment).toHaveBeenCalledWith({
        productId: "prod-whey",
        targetStock: 4,
      }),
    );
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Inventario ajustado", {
        description: "El stock de «Proteína whey» quedó en 4 unidades.",
      }),
    );
  });
});
