import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/shared/test/render";

import { Products } from "./products-page";

const { getProducts, getCategories } = vi.hoisted(() => ({
  getProducts: vi.fn(),
  getCategories: vi.fn(),
}));

vi.mock("@/features/products/api/product.api", () => ({
  getProducts,
  getProductById: vi.fn(),
  createProduct: vi.fn(),
  updateProduct: vi.fn(),
  changeProductStatus: vi.fn(),
  getProductErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

vi.mock("@/features/categories/api/category.api", () => ({
  getCategories,
}));

vi.mock("@/features/inventory/api/inventory.api", () => ({
  createInventoryAdjustment: vi.fn(),
  createInventoryEntry: vi.fn(),
  getInventoryErrorMessage: (_error: unknown, fallback: string) => fallback,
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
const crossFitRope = {
  id: "prod-rope",
  name: "Cuerda CrossFit",
  price: 45000,
  stock: 3,
  isActive: false,
  category: { id: "cat-gear", name: "Accesorios TRX" },
};

beforeEach(() => {
  vi.clearAllMocks();
  getProducts.mockResolvedValue([shoutedWhey, crossFitRope]);
  getCategories.mockResolvedValue([
    { id: "cat-supplements", name: "SUPLEMENTOS", status: true },
    { id: "cat-gear", name: "Accesorios TRX", status: true },
    { id: "cat-old", name: "ropa vieja", status: false },
  ]);
});

async function openRowAction(user: User, rowName: string, action: RegExp) {
  await user.click(
    await screen.findByRole("button", { name: `Acciones para ${rowName}` }),
  );
  await user.click(await screen.findByRole("menuitem", { name: action }));
}

describe("Products - display names", () => {
  it("shows single-case product and category names in sentence case in the table", async () => {
    renderWithProviders(<Products />);

    const table = await screen.findByRole("table");
    expect(within(table).getByText("Proteína whey")).toBeInTheDocument();
    expect(within(table).queryByText("PROTEÍNA WHEY")).not.toBeInTheDocument();
    expect(within(table).getAllByText("Suplementos").length).toBeGreaterThan(0);
    expect(within(table).queryByText("SUPLEMENTOS")).not.toBeInTheDocument();
  });

  it("keeps mixed-case names such as «Cuerda CrossFit» unchanged", async () => {
    renderWithProviders(<Products />);

    const table = await screen.findByRole("table");
    expect(within(table).getByText("Cuerda CrossFit")).toBeInTheDocument();
    expect(within(table).getAllByText("Accesorios TRX").length).toBeGreaterThan(0);
    expect(
      screen.getByRole("button", { name: "Acciones para Cuerda CrossFit" }),
    ).toBeInTheDocument();
  });

  it("names the formatted product in the row actions button", async () => {
    renderWithProviders(<Products />);

    expect(
      await screen.findByRole("button", { name: "Acciones para Proteína whey" }),
    ).toBeInTheDocument();
  });

  it("quotes the formatted name in the status confirmation", async () => {
    const { user } = renderWithProviders(<Products />);

    await openRowAction(user, "Proteína whey", /desactivar producto/i);
    const dialog = await screen.findByRole("alertdialog", {
      name: "Desactivar producto",
    });

    expect(dialog).toHaveTextContent(
      "¿Seguro que deseas desactivar el producto «Proteína whey»?",
    );
  });

  it("shows formatted category names in the category filter options", async () => {
    const { user } = renderWithProviders(<Products />);

    await user.click(
      await screen.findByRole("combobox", { name: "Filtrar por categoría" }),
    );

    expect(await screen.findByRole("option", { name: "Suplementos" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Accesorios TRX" })).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: "Ropa vieja (inactiva)" }),
    ).toBeInTheDocument();
  });

  it("shows formatted product and category names in the detail dialog", async () => {
    const { user } = renderWithProviders(<Products />);

    await openRowAction(user, "Proteína whey", /ver detalle/i);
    const dialog = await screen.findByRole("dialog", {
      name: "Detalle del producto",
    });

    expect(within(dialog).getByText("Proteína whey")).toBeInTheDocument();
    expect(within(dialog).getByText("Suplementos")).toBeInTheDocument();
    expect(within(dialog).queryByText("PROTEÍNA WHEY")).not.toBeInTheDocument();
  });

  it("shows the formatted name in the read-only field of the entry dialog", async () => {
    const { user } = renderWithProviders(<Products />);

    await openRowAction(user, "Proteína whey", /registrar entrada/i);
    const dialog = await screen.findByRole("dialog", { name: /registrar entrada/i });

    expect(within(dialog).getByLabelText(/nombre del producto/i)).toHaveValue(
      "Proteína whey",
    );
  });

  it("opens the edit dialog with the raw stored name and formatted category options", async () => {
    const { user } = renderWithProviders(<Products />);

    await openRowAction(user, "Proteína whey", /editar producto/i);
    const dialog = await screen.findByRole("dialog", { name: /editar producto/i });

    expect(within(dialog).getByLabelText(/nombre del producto/i)).toHaveValue(
      "PROTEÍNA WHEY",
    );
    expect(within(dialog).getByRole("combobox")).toHaveTextContent("Suplementos");
  });

  it("still finds the product when searching in lowercase", async () => {
    const { user } = renderWithProviders(<Products />);
    const table = await screen.findByRole("table");

    await user.type(
      screen.getByRole("textbox", { name: "Buscar productos" }),
      "proteína",
    );

    expect(within(table).getByText("Proteína whey")).toBeInTheDocument();
    expect(within(table).queryByText("Cuerda CrossFit")).not.toBeInTheDocument();
  });
});
