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
} = vi.hoisted(() => ({
  getProducts: vi.fn(),
  createProduct: vi.fn(),
  updateProduct: vi.fn(),
  getCategories: vi.fn(),
  createInventoryAdjustment: vi.fn(),
  createInventoryEntry: vi.fn(),
}));

vi.mock("@/features/products/api/product.api", () => ({
  getProducts,
  createProduct,
  updateProduct,
  changeProductStatus: vi.fn(),
  getProductErrorMessage: (_e: unknown, fallback: string) => fallback,
}));

vi.mock("@/features/categories/api/category.api", () => ({
  getCategories,
}));

vi.mock("@/features/inventory/api/inventory.api", () => ({
  createInventoryAdjustment,
  createInventoryEntry,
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

describe("Products - estado de las categorías en los diálogos", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getProducts.mockResolvedValue([product]);
  });

  async function openCreate(
    user: ReturnType<typeof renderWithProviders>["user"],
  ) {
    await user.click(
      await screen.findByRole("button", { name: /nuevo producto/i }),
    );
    return screen.findByRole("dialog", { name: /nuevo producto/i });
  }

  it("si las categorías fallan muestra el error con Reintentar y reconsulta", async () => {
    getCategories.mockRejectedValueOnce(new Error("boom"));
    getCategories.mockResolvedValue([category]);
    const { user } = renderWithProviders(<Products />);
    const dialog = await openCreate(user);

    expect(
      await within(dialog).findByText(/no se pudieron cargar las categorías/i),
    ).toBeInTheDocument();
    expect(
      within(dialog).queryByText(/no hay categorías activas/i),
    ).not.toBeInTheDocument();

    await user.click(
      within(dialog).getByRole("button", { name: /reintentar/i }),
    );

    await waitFor(() => expect(getCategories).toHaveBeenCalledTimes(2));
    await waitFor(() =>
      expect(
        within(dialog).queryByText(/no se pudieron cargar las categorías/i),
      ).not.toBeInTheDocument(),
    );
  });

  it("mientras cargan las categorías no dice que no hay categorías", async () => {
    getCategories.mockImplementation(() => new Promise(() => {}));
    const { user } = renderWithProviders(<Products />);
    const dialog = await openCreate(user);

    expect(
      within(dialog).getByText(/cargando categorías/i),
    ).toBeInTheDocument();
    expect(
      within(dialog).queryByText(/no hay categorías activas/i),
    ).not.toBeInTheDocument();
  });

  it("con lista realmente vacía mantiene el mensaje de crear categoría", async () => {
    getCategories.mockResolvedValue([]);
    const { user } = renderWithProviders(<Products />);
    const dialog = await openCreate(user);

    expect(
      await within(dialog).findByText(/no hay categorías activas/i),
    ).toBeInTheDocument();
  });

  it("si solo falta la categoría, enviar mueve el foco a la categoría", async () => {
    getCategories.mockResolvedValue([category]);
    const { user } = renderWithProviders(<Products />);
    const dialog = await openCreate(user);

    await user.type(
      within(dialog).getByLabelText(/nombre del producto/i),
      "Guantes",
    );
    await user.type(within(dialog).getByLabelText(/precio unitario/i), "25000");
    await user.click(
      within(dialog).getByRole("button", { name: /guardar producto/i }),
    );

    await waitFor(() =>
      expect(within(dialog).getByRole("combobox")).toHaveFocus(),
    );
  });

  it("en edición, si las categorías fallan muestra error con Reintentar", async () => {
    getCategories.mockRejectedValue(new Error("boom"));
    const { user } = renderWithProviders(<Products />);
    const dialog = await openEditDialog(user);

    expect(
      await within(dialog).findByText(/no se pudieron cargar las categorías/i),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: /reintentar/i }),
    ).toBeInTheDocument();
  });
});

describe("Products - importes con decimales o ambiguos", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getProducts.mockResolvedValue([product]);
    getCategories.mockResolvedValue([category]);
  });

  async function openCreate(
    user: ReturnType<typeof renderWithProviders>["user"],
  ) {
    await user.click(
      await screen.findByRole("button", { name: /nuevo producto/i }),
    );
    return screen.findByRole("dialog", { name: /nuevo producto/i });
  }

  async function openInventory(
    user: ReturnType<typeof renderWithProviders>["user"],
    action: RegExp,
  ) {
    await user.click(
      await screen.findByRole("button", {
        name: /acciones para proteína whey/i,
      }),
    );
    await user.click(await screen.findByRole("menuitem", { name: action }));
    return screen.findByRole("dialog", { name: action });
  }

  it("crear con precio vacío muestra 'Ingresa el precio.'", async () => {
    const { user } = renderWithProviders(<Products />);
    const dialog = await openCreate(user);

    await user.clear(within(dialog).getByLabelText(/precio unitario/i));
    await user.click(
      within(dialog).getByRole("button", { name: /guardar producto/i }),
    );

    expect(
      await within(dialog).findByText("Ingresa el precio."),
    ).toBeInTheDocument();
    expect(createProduct).not.toHaveBeenCalled();
  });

  it.each([["45.00"], ["4500,50"], ["1.500,000"], ["1.500.00"]])(
    "crear con precio %s no guarda y pide pesos enteros",
    async (text) => {
      const { user } = renderWithProviders(<Products />);
      const dialog = await openCreate(user);
      const price = within(dialog).getByLabelText(/precio unitario/i);

      await user.clear(price);
      await user.type(price, text);
      await user.click(
        within(dialog).getByRole("button", { name: /guardar producto/i }),
      );

      expect(
        await within(dialog).findByText(
          "Escribe un precio válido en pesos enteros, sin centavos.",
        ),
      ).toBeInTheDocument();
      expect(price).toHaveValue(text);
      expect(createProduct).not.toHaveBeenCalled();
    },
  );

  it.each([["45.00"], ["4500,50"], ["1.500,000"]])(
    "editar con precio %s no guarda y pide pesos enteros",
    async (text) => {
      const { user } = renderWithProviders(<Products />);
      const dialog = await openEditDialog(user);
      const price = within(dialog).getByLabelText(/precio unitario/i);

      await user.clear(price);
      await user.type(price, text);
      await user.click(
        within(dialog).getByRole("button", { name: /guardar cambios/i }),
      );

      expect(
        await within(dialog).findByText(
          "Escribe un precio válido en pesos enteros, sin centavos.",
        ),
      ).toBeInTheDocument();
      expect(updateProduct).not.toHaveBeenCalled();
    },
  );

  it("editar con precio vacío muestra 'Ingresa el precio.'", async () => {
    const { user } = renderWithProviders(<Products />);
    const dialog = await openEditDialog(user);

    await user.clear(within(dialog).getByLabelText(/precio unitario/i));
    await user.click(
      within(dialog).getByRole("button", { name: /guardar cambios/i }),
    );

    expect(
      await within(dialog).findByText("Ingresa el precio."),
    ).toBeInTheDocument();
    expect(updateProduct).not.toHaveBeenCalled();
  });

  it("crear con stock vacío muestra 'Ingresa el stock.'", async () => {
    const { user } = renderWithProviders(<Products />);
    const dialog = await openCreate(user);

    await user.clear(within(dialog).getByLabelText(/stock inicial/i));
    await user.click(
      within(dialog).getByRole("button", { name: /guardar producto/i }),
    );

    expect(
      await within(dialog).findByText("Ingresa el stock."),
    ).toBeInTheDocument();
    expect(createProduct).not.toHaveBeenCalled();
  });

  it.each([["4,5"], ["10.00"], ["1.500,000"]])(
    "crear con stock %s no guarda, pide una cantidad entera y no muestra 'NaN'",
    async (text) => {
      const { user } = renderWithProviders(<Products />);
      const dialog = await openCreate(user);
      const stock = within(dialog).getByLabelText(/stock inicial/i);

      await user.clear(stock);
      await user.type(stock, text);
      await user.click(
        within(dialog).getByRole("button", { name: /guardar producto/i }),
      );

      expect(
        await within(dialog).findByText(
          "Escribe el stock como una cantidad entera, sin decimales.",
        ),
      ).toBeInTheDocument();
      expect(within(dialog).queryByText(/NaN/)).toBeNull();
      expect(createProduct).not.toHaveBeenCalled();
    },
  );

  it("registrar entrada vacía muestra 'Ingresa la cantidad.'", async () => {
    const { user } = renderWithProviders(<Products />);
    const dialog = await openInventory(user, /registrar entrada/i);

    await user.clear(within(dialog).getByLabelText(/unidades a ingresar/i));
    await user.click(
      within(dialog).getByRole("button", { name: /registrar entrada/i }),
    );

    expect(
      await within(dialog).findByText("Ingresa la cantidad."),
    ).toBeInTheDocument();
    expect(createInventoryEntry).not.toHaveBeenCalled();
  });

  it.each([["4,5"], ["10.00"], ["1.500,000"]])(
    "registrar entrada con %s no guarda, pide una cantidad entera y no muestra 'NaN'",
    async (text) => {
      const { user } = renderWithProviders(<Products />);
      const dialog = await openInventory(user, /registrar entrada/i);
      const quantity = within(dialog).getByLabelText(/unidades a ingresar/i);

      await user.type(quantity, text);
      await user.click(
        within(dialog).getByRole("button", { name: /registrar entrada/i }),
      );

      expect(
        await within(dialog).findByText(
          "Escribe la cantidad como un número entero, sin decimales.",
        ),
      ).toBeInTheDocument();
      expect(within(dialog).queryByText(/NaN/)).toBeNull();
      expect(createInventoryEntry).not.toHaveBeenCalled();
    },
  );

  it("ajustar inventario con 10.00 no guarda y pide una cantidad entera", async () => {
    const { user } = renderWithProviders(<Products />);
    const dialog = await openInventory(user, /ajustar inventario/i);
    const quantity = within(dialog).getByLabelText(/nuevo stock/i);

    await user.clear(quantity);
    await user.type(quantity, "10.00");
    await user.click(
      within(dialog).getByRole("button", { name: /guardar ajuste/i }),
    );

    expect(
      await within(dialog).findByText(
        "Escribe el stock como una cantidad entera, sin decimales.",
      ),
    ).toBeInTheDocument();
    expect(createInventoryAdjustment).not.toHaveBeenCalled();
  });
});

describe("Products - categorías en caché tras un fallo al recargar", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getProducts.mockResolvedValue([product]);
  });

  it("si hay categorías en caché no muestra el error de carga", async () => {
    getCategories.mockResolvedValueOnce([category]);
    getCategories.mockRejectedValue(new Error("boom"));
    const { user, queryClient } = renderWithProviders(<Products />);

    await waitFor(() =>
      expect(queryClient.getQueryData(["categories"])).toEqual([category]),
    );
    await queryClient.refetchQueries({ queryKey: ["categories"] });
    await waitFor(() =>
      expect(queryClient.getQueryState(["categories"])?.status).toBe("error"),
    );

    await user.click(
      await screen.findByRole("button", { name: /nuevo producto/i }),
    );
    const dialog = await screen.findByRole("dialog", {
      name: /nuevo producto/i,
    });

    expect(
      within(dialog).queryByText(/no se pudieron cargar las categorías/i),
    ).toBeNull();
    await user.click(within(dialog).getByRole("combobox"));
    expect(
      await screen.findByRole("option", { name: "Suplementos" }),
    ).toBeInTheDocument();
  });
});
