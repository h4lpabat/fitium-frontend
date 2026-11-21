import { screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test/render";

import { Products } from "./products";

const { getProducts, createProduct, updateProduct, getCategories } = vi.hoisted(
  () => ({
    getProducts: vi.fn(),
    createProduct: vi.fn(),
    updateProduct: vi.fn(),
    getCategories: vi.fn(),
  }),
);

vi.mock("@/api/product.api", () => ({
  getProducts,
  createProduct,
  updateProduct,
  changeProductStatus: vi.fn(),
  getProductErrorMessage: (_e: unknown, fallback: string) => fallback,
}));

vi.mock("@/api/category.api", () => ({
  getCategories,
}));

vi.mock("@/api/inventory.api", () => ({
  createInventoryAdjustment: vi.fn(),
  createInventoryEntry: vi.fn(),
  getInventoryErrorMessage: (_e: unknown, fallback: string) => fallback,
}));

const category = { id: "cat-1", name: "Suplementos", status: true };
const product = {
  id: "prod-1",
  name: "Proteína whey",
  price: 120000,
  stock: 10,
  isActive: true,
  category: { id: "cat-1", name: "Suplementos" },
};

async function openEditDialog(
  user: ReturnType<typeof renderWithProviders>["user"],
) {
  await user.click(
    await screen.findByRole("button", { name: /acciones para proteína whey/i }),
  );
  await user.click(
    await screen.findByRole("menuitem", { name: /editar producto/i }),
  );
  return screen.findByRole("dialog", { name: /editar producto/i });
}

describe("Products - edición de producto", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getProducts.mockResolvedValue([product]);
    getCategories.mockResolvedValue([category]);
    updateProduct.mockResolvedValue({ ...product, categoryId: "cat-1" });
    createProduct.mockResolvedValue({ ...product, categoryId: "cat-1" });
  });

  it("no envía stock al guardar la edición", async () => {
    const { user } = renderWithProviders(<Products />);
    const dialog = await openEditDialog(user);

    const name = within(dialog).getByLabelText(/nombre del producto/i);
    await user.clear(name);
    await user.type(name, "Proteína isolate");
    await user.click(
      within(dialog).getByRole("button", { name: /guardar cambios/i }),
    );

    await waitFor(() => expect(updateProduct).toHaveBeenCalledTimes(1));
    const [id, payload] = updateProduct.mock.calls[0];
    expect(id).toBe("prod-1");
    expect(payload).toMatchObject({ name: "Proteína isolate", price: 120000 });
    expect(payload).not.toHaveProperty("stock");
  });

  it("muestra el stock actual como texto y no como campo editable", async () => {
    const { user } = renderWithProviders(<Products />);
    const dialog = await openEditDialog(user);

    expect(within(dialog).queryByRole("spinbutton")).not.toBeInTheDocument();
    expect(
      within(dialog).queryByRole("textbox", { name: /stock/i }),
    ).not.toBeInTheDocument();
    expect(within(dialog).getByText(/10 unidades/i)).toBeInTheDocument();
    expect(
      within(dialog).getByText(/ajuste de inventario/i),
    ).toBeInTheDocument();
  });
});

describe("Products - creación de producto", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getProducts.mockResolvedValue([product]);
    getCategories.mockResolvedValue([category]);
    createProduct.mockResolvedValue({ ...product, categoryId: "cat-1" });
  });

  it("sigue enviando el stock inicial", async () => {
    const { user } = renderWithProviders(<Products />);
    await user.click(
      await screen.findByRole("button", { name: /nuevo producto/i }),
    );
    const dialog = await screen.findByRole("dialog", {
      name: /nuevo producto/i,
    });

    await user.click(within(dialog).getByRole("combobox"));
    await user.click(
      await screen.findByRole("option", { name: "Suplementos" }),
    );
    await user.type(
      within(dialog).getByLabelText(/nombre del producto/i),
      "Guantes",
    );
    await user.type(within(dialog).getByLabelText(/precio unitario/i), "25000");
    const stock = within(dialog).getByLabelText(/stock inicial/i);
    await user.clear(stock);
    await user.type(stock, "5");
    await user.click(
      within(dialog).getByRole("button", { name: /guardar producto/i }),
    );

    await waitFor(() => expect(createProduct).toHaveBeenCalledTimes(1));
    expect(createProduct.mock.calls[0][0]).toMatchObject({
      categoryId: "cat-1",
      name: "Guantes",
      stock: 5,
    });
  });
});
