import { act, screen, waitFor, within } from "@testing-library/react";
import { AxiosError, type InternalAxiosRequestConfig } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/shared/test/render";
import { PRODUCTS_QUERY_KEY } from "@/features/products/types/product.type";

import { Products } from "./products-page";

const {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  changeProductStatus,
  getCategories,
  createInventoryAdjustment,
  createInventoryEntry,
  toast,
} = vi.hoisted(() => ({
  getProducts: vi.fn(),
  getProductById: vi.fn(),
  createProduct: vi.fn(),
  updateProduct: vi.fn(),
  changeProductStatus: vi.fn(),
  getCategories: vi.fn(),
  createInventoryAdjustment: vi.fn(),
  createInventoryEntry: vi.fn(),
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}));

vi.mock("@/features/products/api/product.api", () => ({
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  changeProductStatus,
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

vi.mock("sonner", async (importOriginal) => ({
  ...(await importOriginal<typeof import("sonner")>()),
  toast,
}));

type User = ReturnType<typeof renderWithProviders>["user"];

const categories = [
  { id: "cat-1", name: "Suplementos", status: true },
  { id: "cat-2", name: "Accesorios", status: true },
  { id: "cat-3", name: "Ropa", status: true },
];

const whey = {
  id: "prod-1",
  name: "Proteína whey",
  price: 120000,
  stock: 10,
  isActive: true,
  category: { id: "cat-1", name: "Suplementos" },
};
const gloves = {
  id: "prod-2",
  name: "Guantes de entrenamiento",
  price: 45000,
  stock: 3,
  isActive: true,
  category: { id: "cat-2", name: "Accesorios" },
};
const bottle = {
  id: "prod-3",
  name: "Botella térmica",
  price: 30000,
  stock: 0,
  isActive: true,
  category: { id: "cat-2", name: "Accesorios" },
};
const creatine = {
  id: "prod-4",
  name: "Creatina",
  price: 80000,
  stock: 20,
  isActive: false,
  category: { id: "cat-1", name: "Suplementos" },
};

const activeCatalog = [whey, gloves, bottle];
const catalog = [whey, gloves, bottle, creatine];

const manyProducts = Array.from({ length: 12 }, (_, index) => ({
  id: `p-${index + 1}`,
  name: `Producto ${String(index + 1).padStart(2, "0")}`,
  price: 10000 + index * 1000,
  stock: 50,
  isActive: true,
  category: index < 7 ? whey.category : gloves.category,
}));

/** Nombres de producto en el orden en que se ven (primera línea de la celda). */
function visibleNames() {
  const table = screen.getByRole("table");
  return within(table)
    .getAllByRole("row")
    .slice(1)
    .map(
      (row) =>
        // The second line of the cell (phones) is the stock.
        within(row).getAllByRole("cell")[0].querySelector("p")?.textContent,
    );
}

/** Rango visible del pie de la tabla (no la región sr-only de anuncios). */
function visibleRange() {
  const [range] = screen
    .getAllByText(/^Mostrando/)
    .filter((element) => !element.classList.contains("sr-only"));
  return range;
}

function getAvailabilityFilter() {
  return screen.getByRole("group", { name: "Filtrar por disponibilidad" });
}

function availabilityOptions() {
  return within(getAvailabilityFilter())
    .getAllByRole("button")
    .map((option) => option.textContent);
}

function rowMenuButton(name: string) {
  return screen.findByRole("button", {
    name: new RegExp(`acciones para ${name}`, "i"),
  });
}

async function openRowAction(user: User, product: string, action: RegExp) {
  await user.click(await rowMenuButton(product));
  await user.click(await screen.findByRole("menuitem", { name: action }));
}

async function openCreateDialog(user: User) {
  await user.click(
    await screen.findByRole("button", { name: /nuevo producto/i }),
  );
  return screen.findByRole("dialog", { name: /nuevo producto/i });
}

function uncertainWriteError() {
  return new AxiosError("timeout", "ECONNABORTED", {
    method: "post",
    url: "/inventory/entries",
  } as InternalAxiosRequestConfig);
}

beforeEach(() => {
  vi.clearAllMocks();
  getCategories.mockResolvedValue(categories);
  getProducts.mockResolvedValue(activeCatalog);
});

describe("Products - lista", () => {
  it("muestra cada producto con categoría, estado, precio y stock, y las métricas", async () => {
    renderWithProviders(<Products />);

    const table = await screen.findByRole("table");
    expect(visibleNames()).toEqual([
      "Botella térmica",
      "Guantes de entrenamiento",
      "Proteína whey",
    ]);
    const wheyRow = within(table).getByText("Proteína whey").closest("tr")!;
    expect(within(wheyRow).getAllByText("Suplementos").length).toBeGreaterThan(
      0,
    );
    expect(within(wheyRow).getByText("Activo")).toBeInTheDocument();
    expect(within(wheyRow).getByText(/120\.000/)).toBeInTheDocument();
    expect(within(wheyRow).getAllByText("10 unidades").length).toBeGreaterThan(0);

    expect(availabilityOptions()).toEqual(["Todos 3", "Stock bajo 2", "Inactivos 0"]);
    expect(screen.getByText(/^Valor del inventario/)).toHaveTextContent(/1\.335\.000/);
  });

  it("el stock bajo y el agotado se indican con texto, no solo con color", async () => {
    renderWithProviders(<Products />);
    const table = await screen.findByRole("table");

    expect(
      within(table).getAllByText("3 unidades · stock bajo").length,
    ).toBeGreaterThan(0);
    expect(within(table).getAllByText("Agotado").length).toBeGreaterThan(0);
  });

  it("muestra «Cargando productos» mientras llega la primera respuesta", async () => {
    getProducts.mockImplementation(() => new Promise(() => {}));
    renderWithProviders(<Products />);

    expect(await screen.findByText("Cargando productos")).toBeInTheDocument();
  });

  it("si la carga falla muestra el error y «Reintentar» vuelve a cargar", async () => {
    getProducts.mockRejectedValueOnce(new Error("boom"));
    const { user } = renderWithProviders(<Products />);

    expect(
      await screen.findByText("No pudimos cargar los productos"),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /reintentar/i }));

    expect(await screen.findByRole("table")).toBeInTheDocument();
    expect(getProducts).toHaveBeenCalledTimes(2);
  });

  it("sin productos muestra el estado vacío y oculta las métricas", async () => {
    getProducts.mockResolvedValue([]);
    renderWithProviders(<Products />);

    expect(
      await screen.findByText("Todavía no hay productos"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Filtrar por disponibilidad" })).toBeNull();
    expect(screen.queryByText(/^Valor del inventario/)).not.toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("empieza en orden alfabético y ordena por producto y por precio (asc ↔ desc)", async () => {
    const { user } = renderWithProviders(<Products />);
    await screen.findByRole("table");
    const ascending = ["Botella térmica", "Guantes de entrenamiento", "Proteína whey"];
    expect(visibleNames()).toEqual(ascending);

    await user.click(screen.getByRole("button", { name: /^producto/i }));
    expect(visibleNames()).toEqual(ascending.toReversed());
    await user.click(screen.getByRole("button", { name: /^producto/i }));
    expect(visibleNames()).toEqual(ascending);

    await user.click(screen.getByRole("button", { name: "A–Z, cambiar el orden" }));
    expect(visibleNames()).toEqual(ascending.toReversed());

    await user.click(screen.getByRole("button", { name: /^precio/i }));
    expect(visibleNames()).toEqual(ascending);
  });

  it("busca por nombre y categoría; sin coincidencias muestra «Sin resultados»", async () => {
    const { user } = renderWithProviders(<Products />);
    await screen.findByRole("table");
    const search = screen.getByRole("textbox", { name: "Buscar productos" });

    await user.type(search, "whey");
    expect(visibleNames()).toEqual(["Proteína whey"]);

    await user.clear(search);
    await user.type(search, "accesorios");
    expect(visibleNames()).toEqual([
      "Botella térmica",
      "Guantes de entrenamiento",
    ]);

    await user.clear(search);
    await user.type(search, "zzz");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getAllByText("Sin resultados").length).toBeGreaterThan(0);
  });

  it("pagina de 10 en 10 (como el resto de tablas) y al buscar vuelve a la primera página", async () => {
    getProducts.mockResolvedValue(manyProducts);
    const { user } = renderWithProviders(<Products />);
    await screen.findByRole("table");

    expect(visibleNames()).toHaveLength(10);
    expect(visibleRange()).toHaveTextContent("Mostrando 1–10 de 12");

    await user.click(screen.getByLabelText("Ir a la página 2"));
    expect(visibleNames()).toEqual(["Producto 11", "Producto 12"]);
    expect(visibleRange()).toHaveTextContent("Mostrando 11–12 de 12");

    await user.type(
      screen.getByRole("textbox", { name: "Buscar productos" }),
      "producto",
    );
    expect(visibleRange()).toHaveTextContent("Mostrando 1–10 de 12");
  });

  it("filtra por categoría, vuelve a la página 1 y avisa si la categoría no tiene productos", async () => {
    getProducts.mockResolvedValue(manyProducts);
    const { user } = renderWithProviders(<Products />);
    await screen.findByRole("table");
    await user.click(screen.getByLabelText("Ir a la página 2"));

    await user.click(
      screen.getByRole("combobox", { name: "Filtrar por categoría" }),
    );
    await user.click(await screen.findByRole("option", { name: "Accesorios" }));

    expect(visibleNames()).toEqual([
      "Producto 08",
      "Producto 09",
      "Producto 10",
      "Producto 11",
      "Producto 12",
    ]);
    expect(visibleRange()).toHaveTextContent("Mostrando 1–5 de 5");

    await user.click(
      screen.getByRole("combobox", { name: "Filtrar por categoría" }),
    );
    await user.click(await screen.findByRole("option", { name: "Ropa" }));
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(
      screen.getAllByText("No hay productos en esta categoría").length,
    ).toBeGreaterThan(0);

    await user.click(
      screen.getByRole("combobox", { name: "Filtrar por categoría" }),
    );
    await user.click(
      await screen.findByRole("option", { name: "Todas las categorías" }),
    );
    expect(visibleRange()).toHaveTextContent("Mostrando 1–10 de 12");
  });
});

describe("Products - detalle", () => {
  it("muestra los datos del producto y al cerrar devuelve el foco al menú de la fila", async () => {
    const { user } = renderWithProviders(<Products />);
    await openRowAction(user, "proteína whey", /ver detalle/i);

    const dialog = await screen.findByRole("dialog", {
      name: "Detalle del producto",
    });
    expect(within(dialog).getByText("Suplementos")).toBeInTheDocument();
    expect(within(dialog).getByText("Precio unitario")).toBeInTheDocument();
    expect(within(dialog).getByText(/^\$\s?120\.000$/)).toBeInTheDocument();
    expect(within(dialog).getAllByText("10 unidades").length).toBeGreaterThan(
      0,
    );
    expect(within(dialog).getByText(/1\.200\.000/)).toBeInTheDocument();
    expect(within(dialog).getByText("Activo")).toBeInTheDocument();
    expect(within(dialog).getByText("Disponible")).toBeInTheDocument();

    await user.click(
      within(dialog).getAllByRole("button", { name: "Cerrar" })[0],
    );
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    await waitFor(async () =>
      expect(await rowMenuButton("proteína whey")).toHaveFocus(),
    );
  });
});

describe("Products - crear", () => {
  it("crea, avisa, cierra, recarga y devuelve el foco a «Nuevo producto»", async () => {
    createProduct.mockResolvedValue({ ...whey, categoryId: "cat-1" });
    const { user } = renderWithProviders(<Products />);
    const dialog = await openCreateDialog(user);

    await user.click(within(dialog).getByRole("combobox"));
    await user.click(await screen.findByRole("option", { name: "Ropa" }));
    await user.type(
      within(dialog).getByLabelText(/nombre del producto/i),
      "  Camiseta  ",
    );
    const price = within(dialog).getByLabelText(/precio unitario/i);
    await user.clear(price);
    await user.type(price, "35000");
    await user.click(
      within(dialog).getByRole("button", { name: /guardar producto/i }),
    );

    await waitFor(() => expect(createProduct).toHaveBeenCalledTimes(1));
    expect(createProduct.mock.calls[0][0]).toEqual({
      categoryId: "cat-3",
      name: "Camiseta",
      price: 35000,
      stock: 1,
    });
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(toast.success).toHaveBeenCalledWith(
      "Producto creado",
      expect.objectContaining({ description: expect.stringMatching(/Camiseta/) }),
    );
    await waitFor(() => expect(getProducts).toHaveBeenCalledTimes(2));
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: /nuevo producto/i }),
      ).toHaveFocus(),
    );
  });

  it("solo ofrece categorías activas", async () => {
    getCategories.mockResolvedValue([
      ...categories,
      { id: "cat-9", name: "Descontinuados", status: false },
    ]);
    const { user } = renderWithProviders(<Products />);
    const dialog = await openCreateDialog(user);

    await user.click(within(dialog).getByRole("combobox"));
    expect(
      await screen.findByRole("option", { name: "Ropa" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("option", { name: /descontinuados/i }),
    ).not.toBeInTheDocument();
  });

  it("valida nombre y precio mínimo sin llamar al servidor", async () => {
    const { user } = renderWithProviders(<Products />);
    const dialog = await openCreateDialog(user);

    await user.type(within(dialog).getByLabelText(/nombre del producto/i), "ab");
    const price = within(dialog).getByLabelText(/precio unitario/i);
    await user.clear(price);
    await user.type(price, "50");
    await user.click(
      within(dialog).getByRole("button", { name: /guardar producto/i }),
    );

    expect(
      await within(dialog).findByText(
        "El nombre debe tener al menos 3 caracteres.",
      ),
    ).toBeInTheDocument();
    expect(within(dialog).getByText(/precio/i, { selector: "[id$=-error]" }))
      .toBeInTheDocument();
    expect(createProduct).not.toHaveBeenCalled();
  });

  it("si el servidor rechaza, el error se ve dentro del diálogo, que sigue abierto", async () => {
    createProduct.mockRejectedValue(new Error("duplicado"));
    const { user } = renderWithProviders(<Products />);
    const dialog = await openCreateDialog(user);

    await user.click(within(dialog).getByRole("combobox"));
    await user.click(await screen.findByRole("option", { name: "Ropa" }));
    await user.type(
      within(dialog).getByLabelText(/nombre del producto/i),
      "Camiseta",
    );
    const price = within(dialog).getByLabelText(/precio unitario/i);
    await user.clear(price);
    await user.type(price, "35000");
    await user.click(
      within(dialog).getByRole("button", { name: /guardar producto/i }),
    );

    expect(
      await within(dialog).findByText("No pudimos crear el producto"),
    ).toBeInTheDocument();
    expect(dialog).toBeInTheDocument();
  });
});

describe("Products - editar", () => {
  it("carga los datos actuales, guarda, avisa, cierra y devuelve el foco al menú de la fila", async () => {
    updateProduct.mockResolvedValue({ ...whey, categoryId: "cat-2" });
    const { user } = renderWithProviders(<Products />);
    await openRowAction(user, "proteína whey", /editar producto/i);
    const dialog = await screen.findByRole("dialog", {
      name: /editar producto/i,
    });

    const name = within(dialog).getByLabelText(/nombre del producto/i);
    expect(name).toHaveValue("Proteína whey");
    expect(within(dialog).getByRole("combobox")).toHaveTextContent(
      "Suplementos",
    );
    expect(within(dialog).getByLabelText(/precio unitario/i)).toHaveValue(
      "120.000",
    );

    await user.click(within(dialog).getByRole("combobox"));
    await user.click(await screen.findByRole("option", { name: "Accesorios" }));
    await user.click(
      within(dialog).getByRole("button", { name: /guardar cambios/i }),
    );

    await waitFor(() =>
      expect(updateProduct).toHaveBeenCalledWith("prod-1", {
        categoryId: "cat-2",
        name: "Proteína whey",
        price: 120000,
      }),
    );
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(toast.success).toHaveBeenCalledWith(
      "Producto actualizado",
      expect.anything(),
    );
    await waitFor(async () =>
      expect(await rowMenuButton("proteína whey")).toHaveFocus(),
    );
  });

  it("al cancelar devuelve el foco al menú de la fila", async () => {
    const { user } = renderWithProviders(<Products />);
    await openRowAction(user, "proteína whey", /editar producto/i);
    const dialog = await screen.findByRole("dialog", {
      name: /editar producto/i,
    });

    await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    await waitFor(async () =>
      expect(await rowMenuButton("proteína whey")).toHaveFocus(),
    );
  });

  it("si el servidor rechaza, muestra el error dentro del diálogo", async () => {
    updateProduct.mockRejectedValue(new Error("boom"));
    const { user } = renderWithProviders(<Products />);
    await openRowAction(user, "proteína whey", /editar producto/i);
    const dialog = await screen.findByRole("dialog", {
      name: /editar producto/i,
    });
    const name = within(dialog).getByLabelText(/nombre del producto/i);
    await user.clear(name);
    await user.type(name, "Proteína isolate");
    await user.click(
      within(dialog).getByRole("button", { name: /guardar cambios/i }),
    );

    expect(
      await within(dialog).findByText("No pudimos editar el producto"),
    ).toBeInTheDocument();
  });
});

describe("Products - movimientos de inventario", () => {
  it("registra una entrada, avisa, cierra y recarga", async () => {
    createInventoryEntry.mockResolvedValue({});
    const { user } = renderWithProviders(<Products />);
    await openRowAction(user, "proteína whey", /registrar entrada/i);
    const dialog = await screen.findByRole("dialog", {
      name: /registrar entrada/i,
    });

    expect(within(dialog).getByLabelText(/nombre del producto/i)).toHaveValue(
      "Proteína whey",
    );
    expect(within(dialog).getByText(/stock actual: 10 unidades/i))
      .toBeInTheDocument();
    const quantity = within(dialog).getByLabelText(/unidades a ingresar/i);
    expect(quantity).toHaveValue("1");
    await user.clear(quantity);
    await user.type(quantity, "4");
    await user.click(
      within(dialog).getByRole("button", { name: /registrar entrada/i }),
    );

    await waitFor(() =>
      expect(createInventoryEntry).toHaveBeenCalledWith({
        productId: "prod-1",
        quantity: 4,
      }),
    );
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(toast.success).toHaveBeenCalledWith(
      "Entrada registrada",
      expect.objectContaining({
        description: 'Se agregaron 4 unidades a «Proteína whey».',
      }),
    );
    await waitFor(() => expect(getProducts).toHaveBeenCalledTimes(2));
  });

  it("ajusta el stock al valor final; sin cambio no envía", async () => {
    createInventoryAdjustment.mockResolvedValue({});
    const { user } = renderWithProviders(<Products />);
    await openRowAction(user, "proteína whey", /ajustar inventario/i);
    const dialog = await screen.findByRole("dialog", {
      name: /ajustar inventario/i,
    });

    const quantity = within(dialog).getByLabelText(/nuevo stock/i);
    expect(quantity).toHaveValue("10");
    expect(
      within(dialog).getByText(/el stock no cambió/i),
    ).toBeInTheDocument();
    await user.click(
      within(dialog).getByRole("button", { name: /guardar ajuste/i }),
    );
    expect(createInventoryAdjustment).not.toHaveBeenCalled();

    await user.clear(quantity);
    await user.type(quantity, "1");
    await user.click(
      within(dialog).getByRole("button", { name: /guardar ajuste/i }),
    );

    await waitFor(() =>
      expect(createInventoryAdjustment).toHaveBeenCalledWith({
        productId: "prod-1",
        targetStock: 1,
      }),
    );
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(toast.success).toHaveBeenCalledWith(
      "Inventario ajustado",
      expect.objectContaining({
        description: 'El stock de «Proteína whey» quedó en 1 unidad.',
      }),
    );
  });

  it("si registrar la entrada falla, muestra el error dentro del diálogo", async () => {
    createInventoryEntry.mockRejectedValue(new Error("boom"));
    const { user } = renderWithProviders(<Products />);
    await openRowAction(user, "proteína whey", /registrar entrada/i);
    const dialog = await screen.findByRole("dialog", {
      name: /registrar entrada/i,
    });

    await user.click(
      within(dialog).getByRole("button", { name: /registrar entrada/i }),
    );

    expect(
      await within(dialog).findByText("No pudimos registrar la entrada"),
    ).toBeInTheDocument();
    expect(dialog).toBeInTheDocument();
  });

  it("al cerrar devuelve el foco al menú de la fila", async () => {
    const { user } = renderWithProviders(<Products />);
    await openRowAction(user, "proteína whey", /ajustar inventario/i);
    const dialog = await screen.findByRole("dialog", {
      name: /ajustar inventario/i,
    });

    await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    await waitFor(async () =>
      expect(await rowMenuButton("proteína whey")).toHaveFocus(),
    );
  });
});

describe("Products - activar / desactivar", () => {
  it("activa un producto inactivo tras confirmar y devuelve el foco al menú", async () => {
    getProducts.mockResolvedValue(catalog);
    getProductById.mockResolvedValue({ ...creatine, categoryId: "cat-1" });
    changeProductStatus.mockResolvedValue({});
    const { user } = renderWithProviders(<Products />);
    await openRowAction(user, "creatina", /activar producto/i);

    const dialog = await screen.findByRole("alertdialog", {
      name: "Activar producto",
    });
    expect(within(dialog).getByText("«Creatina»")).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: /^activar$/i }));

    await waitFor(() =>
      expect(changeProductStatus).toHaveBeenCalledWith("prod-4"),
    );
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(toast.success).toHaveBeenCalledWith(
      "Producto activado",
      expect.anything(),
    );
    await waitFor(async () =>
      expect(await rowMenuButton("creatina")).toHaveFocus(),
    );
  });

  it("si el producto ya no existe avisa y no envía el cambio", async () => {
    getProductById.mockRejectedValue(
      new AxiosError("not found", "ERR_BAD_REQUEST", undefined, undefined, {
        status: 404,
        data: {},
        statusText: "Not Found",
        headers: {},
        config: {} as InternalAxiosRequestConfig,
      }),
    );
    const { user } = renderWithProviders(<Products />);
    await openRowAction(user, "proteína whey", /desactivar producto/i);
    await screen.findByRole("alertdialog");
    await user.click(screen.getByRole("button", { name: /^desactivar$/i }));

    await waitFor(() =>
      expect(toast.warning).toHaveBeenCalledWith(
        "Este producto ya no existe",
        expect.anything(),
      ),
    );
    expect(changeProductStatus).not.toHaveBeenCalled();
  });

  it("si cambiar el estado falla, el error se ve dentro del diálogo, que sigue abierto", async () => {
    getProductById.mockResolvedValue({ ...whey, categoryId: "cat-1" });
    changeProductStatus.mockRejectedValue(new Error("boom"));
    const { user } = renderWithProviders(<Products />);
    await openRowAction(user, "proteína whey", /desactivar producto/i);
    const dialog = await screen.findByRole("alertdialog");
    await user.click(screen.getByRole("button", { name: /^desactivar$/i }));

    expect(
      await within(dialog).findByText("No pudimos cambiar el estado"),
    ).toBeInTheDocument();
    expect(dialog).toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// Comportamientos nuevos de la migración (escritos en ROJO antes de migrar).
// ---------------------------------------------------------------------------

describe("Products - comportamientos nuevos", () => {
  it("busca por INICIO de palabra: «activo» no encuentra inactivos ni «otein» encuentra «Proteína»", async () => {
    getProducts.mockResolvedValue(catalog);
    const { user } = renderWithProviders(<Products />);
    await screen.findByRole("table");
    const search = screen.getByRole("textbox", { name: "Buscar productos" });

    await user.type(search, "activo");
    expect(visibleNames()).toEqual([
      "Botella térmica",
      "Guantes de entrenamiento",
      "Proteína whey",
    ]);

    await user.clear(search);
    await user.type(search, "inac");
    expect(visibleNames()).toEqual(["Creatina"]);

    await user.clear(search);
    await user.type(search, "otein");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("busca sin distinguir mayúsculas ni TILDES", async () => {
    const { user } = renderWithProviders(<Products />);
    await screen.findByRole("table");

    await user.type(
      screen.getByRole("textbox", { name: "Buscar productos" }),
      "PROTEINA",
    );

    expect(visibleNames()).toEqual(["Proteína whey"]);
  });

  it("anuncia el rango y la búsqueda sin resultados en una única región de estado", async () => {
    getProducts.mockResolvedValue(manyProducts);
    const { user } = renderWithProviders(<Products />);
    await screen.findByRole("table");

    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Mostrando 1–10 de 12 resultados",
    );

    await user.type(
      screen.getByRole("textbox", { name: "Buscar productos" }),
      "zzz",
    );
    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Sin resultados para «zzz»",
    );
  });

  it("cerrar «Nuevo producto» con cambios pide confirmación y «Descartar cambios» devuelve el foco", async () => {
    const { user } = renderWithProviders(<Products />);
    const dialog = await openCreateDialog(user);
    await user.type(
      within(dialog).getByLabelText(/nombre del producto/i),
      "Camiseta",
    );

    await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));
    const confirm = await screen.findByRole("alertdialog", {
      name: "¿Descartar los cambios?",
    });
    await user.click(
      within(confirm).getByRole("button", { name: "Descartar cambios" }),
    );

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: /nuevo producto/i }),
      ).toHaveFocus(),
    );
  });

  it("cerrar «Editar producto» con cambios pide confirmación; «Seguir editando» conserva lo escrito", async () => {
    const { user } = renderWithProviders(<Products />);
    await openRowAction(user, "proteína whey", /editar producto/i);
    const dialog = await screen.findByRole("dialog", {
      name: /editar producto/i,
    });
    const name = within(dialog).getByLabelText(/nombre del producto/i);
    await user.type(name, " 2");

    await user.keyboard("{Escape}");
    const confirm = await screen.findByRole("alertdialog", {
      name: "¿Descartar los cambios?",
    });
    await user.click(
      within(confirm).getByRole("button", { name: "Seguir editando" }),
    );

    await waitFor(() => expect(confirm).not.toBeInTheDocument());
    expect(name).toHaveValue("Proteína whey 2");
  });

  it("si crear falla, el error no se duplica en un aviso flotante", async () => {
    createProduct.mockRejectedValue(new Error("duplicado"));
    const { user } = renderWithProviders(<Products />);
    const dialog = await openCreateDialog(user);
    await user.click(within(dialog).getByRole("combobox"));
    await user.click(await screen.findByRole("option", { name: "Ropa" }));
    await user.type(
      within(dialog).getByLabelText(/nombre del producto/i),
      "Camiseta",
    );
    await user.type(within(dialog).getByLabelText(/precio unitario/i), "35000");
    await user.click(
      within(dialog).getByRole("button", { name: /guardar producto/i }),
    );

    await within(dialog).findByText("No pudimos crear el producto");
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("si editar falla, el error no se duplica en un aviso flotante", async () => {
    updateProduct.mockRejectedValue(new Error("boom"));
    const { user } = renderWithProviders(<Products />);
    await openRowAction(user, "proteína whey", /editar producto/i);
    const dialog = await screen.findByRole("dialog", {
      name: /editar producto/i,
    });
    await user.type(within(dialog).getByLabelText(/nombre del producto/i), "!");
    await user.click(
      within(dialog).getByRole("button", { name: /guardar cambios/i }),
    );

    await within(dialog).findByText("No pudimos editar el producto");
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("si registrar la entrada falla, el error no se duplica en un aviso flotante", async () => {
    createInventoryEntry.mockRejectedValue(new Error("boom"));
    const { user } = renderWithProviders(<Products />);
    await openRowAction(user, "proteína whey", /registrar entrada/i);
    const dialog = await screen.findByRole("dialog", {
      name: /registrar entrada/i,
    });
    await user.click(
      within(dialog).getByRole("button", { name: /registrar entrada/i }),
    );

    await within(dialog).findByText("No pudimos registrar la entrada");
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("si cambiar el estado falla, no hay aviso flotante de error", async () => {
    getProductById.mockResolvedValue({ ...whey, categoryId: "cat-1" });
    changeProductStatus.mockRejectedValue(new Error("boom"));
    const { user } = renderWithProviders(<Products />);
    await openRowAction(user, "proteína whey", /desactivar producto/i);
    const dialog = await screen.findByRole("alertdialog");
    await user.click(screen.getByRole("button", { name: /^desactivar$/i }));

    await within(dialog).findByText("No pudimos cambiar el estado");
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("si la entrada queda sin confirmar (timeout), avisa que no sabemos si se guardó y recarga la lista", async () => {
    createInventoryEntry.mockRejectedValue(uncertainWriteError());
    const { user, queryClient } = renderWithProviders(<Products />);
    await openRowAction(user, "proteína whey", /registrar entrada/i);
    const dialog = await screen.findByRole("dialog", {
      name: /registrar entrada/i,
    });
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");

    await user.click(
      within(dialog).getByRole("button", { name: /registrar entrada/i }),
    );

    expect(
      await within(dialog).findByText(/no sabemos si se guardó/i),
    ).toBeInTheDocument();
    expect(invalidate).toHaveBeenCalledWith(
      expect.objectContaining({ queryKey: PRODUCTS_QUERY_KEY }),
    );
    // No se reintenta solo.
    expect(createInventoryEntry).toHaveBeenCalledTimes(1);
  });

  it("el error de carga de productos no ofrece «Gestionar categorías» (P3-9)", async () => {
    getProducts.mockRejectedValue(new Error("boom"));
    renderWithProviders(<Products />);

    await screen.findByText("No pudimos cargar los productos");
    const errorRegion = screen
      .getByText("No pudimos cargar los productos")
      .closest("[role=alert]")!;
    expect(
      within(errorRegion as HTMLElement).queryByRole("link", {
        name: /gestionar categorías/i,
      }),
    ).not.toBeInTheDocument();
  });

  it("el precio de «Nuevo producto» empieza vacío y el mínimo se explica como $ 100 (P3-10)", async () => {
    const { user } = renderWithProviders(<Products />);
    const dialog = await openCreateDialog(user);
    const price = within(dialog).getByLabelText(/precio unitario/i);

    expect(price).toHaveValue("");
    await user.type(price, "50");
    await user.click(
      within(dialog).getByRole("button", { name: /guardar producto/i }),
    );

    expect(
      await within(dialog).findByText(/^El precio mínimo es \$\s?100\.$/),
    ).toBeInTheDocument();
  });

  it("el filtro de categoría distingue las categorías inactivas (P3-24)", async () => {
    getCategories.mockResolvedValue([
      ...categories,
      { id: "cat-9", name: "Descontinuados", status: false },
    ]);
    const { user } = renderWithProviders(<Products />);
    await screen.findByRole("table");

    await user.click(
      screen.getByRole("combobox", { name: "Filtrar por categoría" }),
    );
    expect(
      await screen.findByRole("option", { name: "Descontinuados (inactiva)" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Ropa" })).toBeInTheDocument();
  });

  it("«Valor del inventario» y «Stock bajo» solo cuentan productos activos (P3-26)", async () => {
    getProducts.mockResolvedValue([
      ...catalog,
      { ...gloves, id: "prod-5", name: "Cinturón", stock: 2, isActive: false },
    ]);
    renderWithProviders(<Products />);
    await screen.findByRole("table");

    expect(availabilityOptions()).toEqual(["Todos 5", "Stock bajo 2", "Inactivos 2"]);
    expect(screen.getByText(/^Valor del inventario/)).toHaveTextContent(/1\.335\.000/);
  });
});

describe("Products - compact list", () => {
  beforeEach(() => {
    getProducts.mockResolvedValue(catalog);
  });

  it("filters with the figures, which count within the chosen category", async () => {
    const { user } = renderWithProviders(<Products />);
    await screen.findByRole("table");
    const filter = within(getAvailabilityFilter());

    await user.click(filter.getByRole("button", { name: "Stock bajo 2" }));
    expect(visibleNames()).toEqual(["Botella térmica", "Guantes de entrenamiento"]);
    expect(filter.getByRole("button", { name: "Stock bajo 2" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await user.click(filter.getByRole("button", { name: "Inactivos 1" }));
    expect(visibleNames()).toEqual(["Creatina"]);

    await user.click(screen.getByRole("combobox", { name: "Filtrar por categoría" }));
    await user.click(await screen.findByRole("option", { name: "Accesorios" }));
    expect(availabilityOptions()).toEqual(["Todos 2", "Stock bajo 2", "Inactivos 0"]);
  });

  it("offers the way back when the filters and the search leave nothing", async () => {
    const { user } = renderWithProviders(<Products />);
    await screen.findByRole("table");
    await user.click(screen.getByRole("button", { name: "Inactivos 1" }));
    await user.click(screen.getByRole("combobox", { name: "Filtrar por categoría" }));
    await user.click(await screen.findByRole("option", { name: "Accesorios" }));
    await user.type(screen.getByRole("textbox", { name: "Buscar productos" }), "zzz");

    await user.click(screen.getByRole("button", { name: "Ver todos los productos" }));

    expect(visibleNames()).toHaveLength(4);
    expect(screen.getByRole("textbox", { name: "Buscar productos" })).toHaveValue("");
    expect(screen.getByRole("heading", { name: "Catálogo de productos" })).toHaveFocus();
  });

  it("opens the detail from the product name and returns the focus to it", async () => {
    const { user } = renderWithProviders(<Products />);
    const nameButton = await screen.findByRole("button", { name: "Proteína whey" });

    await user.click(nameButton);
    const dialog = await screen.findByRole("dialog", { name: "Detalle del producto" });
    await user.keyboard("{Escape}");

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    await waitFor(() => expect(nameButton).toHaveFocus());
  });

  it("edits with one direct button in the row", async () => {
    const { user } = renderWithProviders(<Products />);
    const editButton = await screen.findByRole("button", { name: "Editar Proteína whey" });

    await user.click(editButton);

    const dialog = await screen.findByRole("dialog", { name: "Editar producto" });
    await user.keyboard("{Escape}");

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    await waitFor(() => expect(editButton).toHaveFocus());
  });

  it("does not call low stock an inactive product, as the figure does", async () => {
    getProducts.mockResolvedValue([{ ...creatine, stock: 3 }]);
    renderWithProviders(<Products />);
    const table = await screen.findByRole("table");

    expect(table.querySelector("[data-slot=row-stock]")).toHaveTextContent(
      /^Inactivo · 3 unidades$/,
    );
    expect(within(table).queryByText(/stock bajo/)).not.toBeInTheDocument();
    expect(availabilityOptions()).toContain("Stock bajo 0");
  });

  it("moves the focus to the list when a stock entry takes the product out of «Stock bajo»", async () => {
    createInventoryEntry.mockResolvedValue({});
    const { user } = renderWithProviders(<Products />);
    await screen.findByRole("table");
    await user.click(screen.getByRole("button", { name: "Stock bajo 2" }));
    let finishReload = (_products: typeof catalog) => {};
    getProducts.mockReturnValue(new Promise((resolve) => { finishReload = resolve; }));

    await openRowAction(user, "guantes", /registrar entrada/i);
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: /^registrar entrada$/i }));
    const menuButton = await rowMenuButton("guantes");
    await waitFor(() => expect(menuButton).toHaveFocus());
    await act(async () => finishReload([whey, { ...gloves, stock: 30 }, bottle, creatine]));

    await waitFor(() => expect(menuButton).not.toBeInTheDocument());
    expect(screen.getByRole("heading", { name: "Catálogo de productos" })).toHaveFocus();
  });

  it("shows only the stock under the name and says when it is inactive", async () => {
    renderWithProviders(<Products />);
    const table = await screen.findByRole("table");
    const secondLines = [...table.querySelectorAll("[data-slot=row-stock]")].map(
      (line) => line.textContent,
    );

    expect(secondLines).toEqual([
      "Agotado",
      "Inactivo · 20 unidades",
      "3 unidades · stock bajo",
      "10 unidades",
    ]);
  });

  it("moves the focus to the list when the reload removes the row from the filter", async () => {
    getProductById.mockResolvedValue({ ...creatine, categoryId: "cat-1" });
    changeProductStatus.mockResolvedValue({});
    const { user } = renderWithProviders(<Products />);
    await screen.findByRole("table");
    await user.click(screen.getByRole("button", { name: "Inactivos 1" }));
    let finishReload = (_products: typeof catalog) => {};
    getProducts.mockReturnValue(new Promise((resolve) => { finishReload = resolve; }));

    await openRowAction(user, "creatina", /activar producto/i);
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: /^activar$/i }));
    const menuButton = await rowMenuButton("creatina");
    await waitFor(() => expect(menuButton).toHaveFocus());
    await act(async () => finishReload([...activeCatalog, { ...creatine, isActive: true }]));

    await waitFor(() => expect(menuButton).not.toBeInTheDocument());
    expect(screen.getByRole("heading", { name: "Catálogo de productos" })).toHaveFocus();
  });

  it("keeps the links to categories and movements also in the phone menu", async () => {
    const { user } = renderWithProviders(<Products />);

    await user.click(screen.getByRole("button", { name: "Más opciones de inventario" }));

    expect(screen.getByRole("menuitem", { name: "Categorías" })).toHaveAttribute(
      "href",
      "/categorias",
    );
    expect(screen.getByRole("menuitem", { name: "Movimientos" })).toHaveAttribute(
      "href",
      "/productos/movimientos",
    );
  });
});
