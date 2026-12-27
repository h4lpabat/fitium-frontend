import { act, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/shared/test/render";

import { CategoryList } from "./category-list-page";

const {
  getCategories,
  getCategoryById,
  changeStatusCategory,
  createCategory,
  editCategory,
  toast,
} = vi.hoisted(() => ({
  getCategories: vi.fn(),
  getCategoryById: vi.fn(),
  changeStatusCategory: vi.fn(),
  createCategory: vi.fn(),
  editCategory: vi.fn(),
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}));

vi.mock("@/features/categories/api/category.api", () => ({
  getCategories,
  getCategoryById,
  changeStatusCategory,
  createCategory,
  editCategory,
  getCategoryErrorMessage: (_e: unknown, fallback: string) => fallback,
}));

vi.mock("sonner", async (importOriginal) => ({
  ...(await importOriginal<typeof import("sonner")>()),
  toast,
}));

type User = ReturnType<typeof renderWithProviders>["user"];

const category = { id: "cat-1", name: "Suplementos", status: true };

const catalog = [
  { id: "cat-1", name: "Suplementos", status: true },
  { id: "cat-2", name: "Accesorios", status: false },
  { id: "cat-3", name: "Bebidas energéticas", status: true },
];

const manyCategories = Array.from({ length: 12 }, (_, index) => ({
  id: `cat-${index + 1}`,
  name: `Categoría ${String(index + 1).padStart(2, "0")}`,
  status: true,
}));

/** Nombres de la columna «Nombre» en el orden en que se ven. */
function visibleNames() {
  const table = screen.getByRole("table");
  return within(table)
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell")[0].textContent);
}

/** Rango visible del pie de la tabla (no la región sr-only de anuncios). */
function visibleRange() {
  const [range] = screen
    .getAllByText(/^Mostrando/)
    .filter((element) => !element.classList.contains("sr-only"));
  return range;
}

function getStatusFilter() {
  return screen.getByRole("group", { name: "Filtrar por estado" });
}

function rowMenuButton(name: string) {
  return screen.findByRole("button", { name: `Más acciones para ${name}` });
}

/** Picks an option of the row menu; returns the button that opened it. */
async function chooseRowAction(user: User, name: string, action: string) {
  const menuButton = await rowMenuButton(name);
  await user.click(menuButton);
  await user.click(await screen.findByRole("menuitem", { name: action }));
  return menuButton;
}

async function confirmDeactivation(user: User) {
  await chooseRowAction(user, "Suplementos", "Desactivar");
  const dialog = await screen.findByRole("alertdialog");
  await user.click(screen.getByRole("button", { name: /^desactivar$/i }));
  return dialog;
}

async function openCreateDialog(user: User) {
  await user.click(
    await screen.findByRole("button", { name: "Nueva categoría" }),
  );
  return screen.findByRole("dialog", { name: "Nueva categoría" });
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("CategoryList - lista", () => {
  beforeEach(() => {
    getCategories.mockResolvedValue(catalog);
  });

  it("muestra cada categoría con su estado, las métricas y el título accesible de la tabla", async () => {
    renderWithProviders(<CategoryList />);

    expect(
      await screen.findByRole("table", { name: "Listado de categorías" }),
    ).toBeInTheDocument();
    expect(visibleNames()).toEqual([
      "Accesorios",
      "Bebidas energéticas",
      "Suplementos",
    ]);

    const accesorios = screen.getByRole("row", { name: /Accesorios/ });
    expect(within(accesorios).getByText("Inactiva")).toBeInTheDocument();
    expect(
      within(accesorios).getByRole("button", { name: "Más acciones para Accesorios" }),
    ).toBeInTheDocument();
    expect(
      within(accesorios).getByRole("button", { name: "Editar Accesorios" }),
    ).toBeInTheDocument();

    expect(
      within(getStatusFilter())
        .getAllByRole("button")
        .map((option) => option.textContent),
    ).toEqual(["Todas 3", "Activas 2", "Inactivas 1"]);
    expect(
      screen.getByRole("heading", { name: "Listado de categorías" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Nueva categoría" }),
    ).toBeInTheDocument();
  });

  it("muestra «Cargando categorías» mientras llega la primera respuesta", async () => {
    getCategories.mockReturnValue(new Promise(() => {}));
    renderWithProviders(<CategoryList />);

    expect(await screen.findByText("Cargando categorías")).toBeInTheDocument();
  });

  it("empieza en orden alfabético y lo invierte con el encabezado o con un solo botón", async () => {
    const { user } = renderWithProviders(<CategoryList />);
    await screen.findByRole("table");
    const ascending = ["Accesorios", "Bebidas energéticas", "Suplementos"];
    expect(visibleNames()).toEqual(ascending);
    expect(screen.getByRole("columnheader", { name: /Nombre/ })).toHaveAttribute(
      "aria-sort",
      "ascending",
    );

    await user.click(screen.getByRole("button", { name: /^Nombre/ }));
    expect(visibleNames()).toEqual(ascending.toReversed());

    await user.click(screen.getByRole("button", { name: "Z–A, cambiar el orden" }));
    expect(visibleNames()).toEqual(ascending);
  });

  it("filters with the figures", async () => {
    const { user } = renderWithProviders(<CategoryList />);
    await screen.findByRole("table");

    const inactiveOption = within(getStatusFilter()).getByRole("button", { name: "Inactivas 1" });
    await user.click(inactiveOption);

    expect(inactiveOption).toHaveAttribute("aria-pressed", "true");
    expect(visibleNames()).toEqual(["Accesorios"]);
  });

  it("offers the way back when the filter and the search leave nothing", async () => {
    const { user } = renderWithProviders(<CategoryList />);
    await screen.findByRole("table");
    await user.click(within(getStatusFilter()).getByRole("button", { name: "Inactivas 1" }));
    await user.type(screen.getByRole("textbox", { name: "Buscar categorías" }), "zzz");

    await user.click(screen.getByRole("button", { name: "Ver todas las categorías" }));

    expect(visibleNames()).toHaveLength(3);
    expect(screen.getByRole("textbox", { name: "Buscar categorías" })).toHaveValue("");
    expect(screen.getByRole("heading", { name: "Listado de categorías" })).toHaveFocus();
  });

  it("sin coincidencias muestra «Sin resultados»", async () => {
    const { user } = renderWithProviders(<CategoryList />);
    await screen.findByRole("table");

    await user.type(
      screen.getByRole("textbox", { name: "Buscar categorías" }),
      "zzz",
    );

    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getByText("Sin resultados")).toBeInTheDocument();
    expect(
      screen.getByText(
        "No hay categorías que coincidan con la búsqueda y el estado elegidos.",
      ),
    ).toBeInTheDocument();
  });

  it("pagina de 10 en 10 y al buscar vuelve a la primera página", async () => {
    getCategories.mockResolvedValue(manyCategories);
    const { user } = renderWithProviders(<CategoryList />);
    await screen.findByRole("table");

    expect(visibleNames()).toHaveLength(10);
    expect(visibleRange()).toHaveTextContent(
      "Mostrando 1–10 de 12",
    );

    await user.click(screen.getByLabelText("Ir a la página 2"));
    expect(visibleNames()).toEqual(["Categoría 11", "Categoría 12"]);
    expect(visibleRange()).toHaveTextContent(
      "Mostrando 11–12 de 12",
    );

    await user.type(
      screen.getByRole("textbox", { name: "Buscar categorías" }),
      "cat",
    );
    expect(visibleNames()).toHaveLength(10);
    expect(visibleNames()[0]).toBe("Categoría 01");
  });

  it("sin categorías muestra el estado vacío y oculta las métricas", async () => {
    getCategories.mockResolvedValue([]);
    renderWithProviders(<CategoryList />);

    expect(
      await screen.findByText("Todavía no hay categorías"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Filtrar por estado" })).toBeNull();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Nueva categoría" }),
    ).toBeInTheDocument();
  });

  it("si la carga falla muestra el error y «Reintentar» vuelve a cargar", async () => {
    getCategories.mockRejectedValueOnce(new Error("red caída"));
    const { user } = renderWithProviders(<CategoryList />);

    expect(
      await screen.findByText("No pudimos cargar las categorías"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Revisa tu conexión e inténtalo de nuevo."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Filtrar por estado" })).toBeNull();

    await user.click(screen.getByRole("button", { name: /Reintentar/ }));

    expect(await screen.findByRole("table")).toBeInTheDocument();
    expect(getCategories).toHaveBeenCalledTimes(2);
  });
});

describe("CategoryList - crear", () => {
  beforeEach(() => {
    getCategories.mockResolvedValue(catalog);
  });

  it("crea la categoría con el nombre sin espacios, avisa, cierra y recarga", async () => {
    createCategory.mockResolvedValue({ id: "cat-9", name: "Ropa", status: true });
    const { user } = renderWithProviders(<CategoryList />);
    const dialog = await openCreateDialog(user);

    const input = within(dialog).getByLabelText("Nombre de la categoría");
    expect(input).toHaveFocus();
    await user.type(input, "  Ropa  ");
    await user.click(
      within(dialog).getByRole("button", { name: "Guardar categoría" }),
    );

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(createCategory).toHaveBeenCalledTimes(1);
    expect(createCategory).toHaveBeenCalledWith("Ropa");
    expect(toast.success).toHaveBeenCalledWith("Categoría creada", {
      description: "«Ropa» ya está disponible para clasificar productos.",
    });
    await waitFor(() => expect(getCategories).toHaveBeenCalledTimes(2));
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Nueva categoría" }),
      ).toHaveFocus(),
    );
  });

  it("si el servidor rechaza, el error se ve una sola vez dentro del diálogo, que sigue abierto", async () => {
    createCategory.mockRejectedValue(new Error("duplicada"));
    const { user } = renderWithProviders(<CategoryList />);
    const dialog = await openCreateDialog(user);

    await user.type(
      within(dialog).getByLabelText("Nombre de la categoría"),
      "Ropa",
    );
    await user.click(
      within(dialog).getByRole("button", { name: "Guardar categoría" }),
    );

    const alerts = await within(dialog).findAllByRole("alert");
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toHaveTextContent("No pudimos crear la categoría");
    expect(alerts[0]).toHaveTextContent("Revisa los datos e inténtalo de nuevo.");
    expect(dialog).toBeInTheDocument();
    expect(createCategory).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["", "El nombre es obligatorio."],
    ["   ", "El nombre es obligatorio."],
    ["ab", "El nombre debe tener al menos 3 caracteres."],
    ["x".repeat(51), "El nombre no puede tener más de 50 caracteres."],
  ])("valida el nombre «%s» sin llamar al servidor", async (value, message) => {
    const { user } = renderWithProviders(<CategoryList />);
    const dialog = await openCreateDialog(user);
    const input = within(dialog).getByLabelText("Nombre de la categoría");

    if (value) {
      await user.type(input, value);
    }
    await user.click(
      within(dialog).getByRole("button", { name: "Guardar categoría" }),
    );

    expect(await within(dialog).findByText(message)).toBeInTheDocument();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription(message);
    expect(createCategory).not.toHaveBeenCalled();
  });

  it("cerrar sin cambios no pide confirmación y devuelve el foco al botón", async () => {
    const { user } = renderWithProviders(<CategoryList />);
    const dialog = await openCreateDialog(user);

    await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Nueva categoría" }),
      ).toHaveFocus(),
    );
  });
});

describe("CategoryList - editar", () => {
  beforeEach(() => {
    getCategories.mockResolvedValue(catalog);
  });

  async function openEditDialog(user: User) {
    const button = await screen.findByRole("button", {
      name: "Editar Suplementos",
    });
    await user.click(button);
    const dialog = await screen.findByRole("dialog", {
      name: "Editar categoría",
    });
    return { button, dialog };
  }

  it("carga el nombre actual, guarda el nuevo, avisa y devuelve el foco a la fila", async () => {
    editCategory.mockResolvedValue({ ...category, name: "Proteínas" });
    const { user } = renderWithProviders(<CategoryList />);
    const { button, dialog } = await openEditDialog(user);

    const input = within(dialog).getByLabelText("Nombre de la categoría");
    expect(input).toHaveValue("Suplementos");
    await user.clear(input);
    await user.type(input, "Proteínas");
    await user.click(
      within(dialog).getByRole("button", { name: "Guardar cambios" }),
    );

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(editCategory).toHaveBeenCalledTimes(1);
    expect(editCategory).toHaveBeenCalledWith("cat-1", "Proteínas");
    expect(toast.success).toHaveBeenCalledWith("Categoría actualizada", {
      description: "El nombre se cambió a «Proteínas».",
    });
    await waitFor(() => expect(getCategories).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(button).toHaveFocus());
  });

  it("si el servidor rechaza, muestra el error en el diálogo", async () => {
    editCategory.mockRejectedValue(new Error("duplicada"));
    const { user } = renderWithProviders(<CategoryList />);
    const { dialog } = await openEditDialog(user);

    const input = within(dialog).getByLabelText("Nombre de la categoría");
    await user.clear(input);
    await user.type(input, "Proteínas");
    await user.click(
      within(dialog).getByRole("button", { name: "Guardar cambios" }),
    );

    const alerts = await within(dialog).findAllByRole("alert");
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toHaveTextContent("No pudimos editar la categoría");
    expect(alerts[0]).toHaveTextContent("Revisa el nombre e inténtalo de nuevo.");
  });

  it("al volver a abrir otra fila carga su nombre", async () => {
    const { user } = renderWithProviders(<CategoryList />);
    const { dialog } = await openEditDialog(user);
    await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));
    await waitFor(() => expect(dialog).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: "Editar Accesorios" }));
    const next = await screen.findByRole("dialog", { name: "Editar categoría" });

    expect(within(next).getByLabelText("Nombre de la categoría")).toHaveValue(
      "Accesorios",
    );
  });
});

describe("CategoryList - activar", () => {
  it("activa una categoría inactiva tras confirmar", async () => {
    getCategories.mockResolvedValue(catalog);
    getCategoryById.mockResolvedValue(catalog[1]);
    changeStatusCategory.mockResolvedValue({ ...catalog[1], status: true });
    const { user } = renderWithProviders(<CategoryList />);

    const button = await chooseRowAction(user, "Accesorios", "Activar");
    const dialog = await screen.findByRole("alertdialog", {
      name: "Activar categoría",
    });
    expect(dialog).toHaveTextContent(
      "¿Seguro que deseas activar la categoría «Accesorios»?",
    );
    await user.click(within(dialog).getByRole("button", { name: /^activar$/i }));

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(changeStatusCategory).toHaveBeenCalledWith("cat-2");
    expect(toast.success).toHaveBeenCalledWith("Categoría activada", {
      description:
        "La categoría volvió a estar disponible para clasificar productos.",
    });
    await waitFor(() => expect(button).toHaveFocus());
  });
});

describe("CategoryList - cambio de estado seguro", () => {
  beforeEach(() => {
    getCategories.mockResolvedValue([category]);
    changeStatusCategory.mockResolvedValue({ ...category, status: false });
  });

  it("si la categoría ya estaba desactivada no envía el cambio y avisa", async () => {
    getCategoryById.mockResolvedValue({ ...category, status: false });
    const { user } = renderWithProviders(<CategoryList />);

    const dialog = await confirmDeactivation(user);

    await waitFor(() =>
      expect(toast.info).toHaveBeenCalledWith(
        "Esta categoría ya estaba desactivada",
        expect.anything(),
      ),
    );
    // No afirma quién lo cambió (puede haber sido el propio usuario).
    expect(toast.info.mock.calls[0][1].description).not.toMatch(/alguien/i);
    expect(changeStatusCategory).not.toHaveBeenCalled();
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(getCategories.mock.calls.length).toBeGreaterThanOrEqual(2);
  });

  it("si el estado coincide con lo que se ve, envía el cambio una vez", async () => {
    getCategoryById.mockResolvedValue(category);
    const { user } = renderWithProviders(<CategoryList />);

    await confirmDeactivation(user);

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        "Categoría desactivada",
        expect.anything(),
      ),
    );
    expect(getCategoryById).toHaveBeenCalledWith("cat-1");
    expect(changeStatusCategory).toHaveBeenCalledTimes(1);
    expect(changeStatusCategory).toHaveBeenCalledWith("cat-1");
  });

  it("mientras la lista se recarga, el botón de cambiar estado sigue habilitado (la pre-lectura protege)", async () => {
    const { user, queryClient } = renderWithProviders(<CategoryList />);
    await screen.findByRole("table");

    getCategories.mockReturnValue(new Promise(() => {}));
    void queryClient.invalidateQueries({ queryKey: ["categories"] });

    await waitFor(() => expect(getCategories).toHaveBeenCalledTimes(2));
    await user.click(await rowMenuButton("Suplementos"));
    expect(screen.getByRole("menuitem", { name: "Desactivar" })).not.toHaveAttribute(
      "aria-disabled",
    );
  });

  it("tras confirmar con éxito, el foco vuelve al botón de la fila aunque la lista siga recargando", async () => {
    getCategoryById.mockResolvedValue(category);
    const { user } = renderWithProviders(<CategoryList />);
    const button = await rowMenuButton("Suplementos");
    getCategories.mockReturnValue(new Promise(() => {}));

    const dialog = await confirmDeactivation(user);

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    await waitFor(() => expect(button).toHaveFocus());
    expect(document.body).not.toHaveFocus();
  });

  it("si la pre-lectura falla, no envía el cambio, muestra el error y el diálogo permite reintentar", async () => {
    getCategoryById.mockRejectedValueOnce(new Error("red caída"));
    getCategoryById.mockResolvedValue(category);
    const { user } = renderWithProviders(<CategoryList />);

    const dialog = await confirmDeactivation(user);

    expect(
      await screen.findByText("No pudimos cambiar el estado"),
    ).toBeInTheDocument();
    expect(changeStatusCategory).not.toHaveBeenCalled();
    expect(dialog).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeEnabled();

    await user.click(screen.getByRole("button", { name: /^desactivar$/i }));
    await waitFor(() => expect(changeStatusCategory).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
  });

  it("si la pre-lectura falla, el usuario puede cancelar y el foco vuelve al botón", async () => {
    getCategoryById.mockRejectedValue(new Error("red caída"));
    const { user } = renderWithProviders(<CategoryList />);
    const button = await rowMenuButton("Suplementos");

    const dialog = await confirmDeactivation(user);
    await screen.findByText("No pudimos cambiar el estado");
    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    await waitFor(() => expect(button).toHaveFocus());
    expect(changeStatusCategory).not.toHaveBeenCalled();
  });
});

/*
 * Comportamientos que la migración cambia a propósito (decisiones del usuario
 * y hallazgos de la auditoría: P1-8, P3-12, P3-18, P3-21, pendiente 4).
 */
describe("CategoryList - comportamientos nuevos", () => {
  beforeEach(() => {
    getCategories.mockResolvedValue(catalog);
  });

  it("busca por INICIO de palabra: «activa» no encuentra inactivas ni «lementos» encuentra «Suplementos»", async () => {
    const { user } = renderWithProviders(<CategoryList />);
    await screen.findByRole("table");
    const search = screen.getByRole("textbox", { name: "Buscar categorías" });

    await user.type(search, "activa");
    expect(visibleNames()).toEqual(["Bebidas energéticas", "Suplementos"]);

    await user.clear(search);
    await user.type(search, "inac");
    expect(visibleNames()).toEqual(["Accesorios"]);

    await user.clear(search);
    await user.type(search, "lementos");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("busca sin distinguir mayúsculas ni TILDES", async () => {
    const { user } = renderWithProviders(<CategoryList />);
    await screen.findByRole("table");

    await user.type(
      screen.getByRole("textbox", { name: "Buscar categorías" }),
      "ENERGETICAS",
    );

    expect(visibleNames()).toEqual(["Bebidas energéticas"]);
  });

  it("anuncia el resultado de la búsqueda y el rango de la página en una única región de estado", async () => {
    getCategories.mockResolvedValue(manyCategories);
    const { user } = renderWithProviders(<CategoryList />);
    await screen.findByRole("table");

    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Mostrando 1–10 de 12 resultados",
    );

    await user.click(screen.getByLabelText("Ir a la página 2"));
    expect(screen.getByRole("status")).toHaveTextContent(
      "Mostrando 11–12 de 12 resultados",
    );

    await user.type(
      screen.getByRole("textbox", { name: "Buscar categorías" }),
      "zzz",
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "Sin resultados para «zzz»",
    );
  });

  it("si crear falla, el error no se duplica en un aviso flotante", async () => {
    createCategory.mockRejectedValue(new Error("duplicada"));
    const { user } = renderWithProviders(<CategoryList />);
    const dialog = await openCreateDialog(user);

    await user.type(
      within(dialog).getByLabelText("Nombre de la categoría"),
      "Ropa",
    );
    await user.click(
      within(dialog).getByRole("button", { name: "Guardar categoría" }),
    );

    await within(dialog).findByRole("alert");
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("si editar falla, el error no se duplica en un aviso flotante", async () => {
    editCategory.mockRejectedValue(new Error("duplicada"));
    const { user } = renderWithProviders(<CategoryList />);
    await user.click(
      await screen.findByRole("button", { name: "Editar Suplementos" }),
    );
    const dialog = await screen.findByRole("dialog", {
      name: "Editar categoría",
    });
    const input = within(dialog).getByLabelText("Nombre de la categoría");
    await user.clear(input);
    await user.type(input, "Proteínas");
    await user.click(
      within(dialog).getByRole("button", { name: "Guardar cambios" }),
    );

    await within(dialog).findByRole("alert");
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("si cambiar el estado falla, el error se ve solo dentro del diálogo", async () => {
    getCategoryById.mockRejectedValue(new Error("red caída"));
    const { user } = renderWithProviders(<CategoryList />);

    const dialog = await confirmDeactivation(user);

    expect(
      await within(dialog).findByText("No pudimos cambiar el estado"),
    ).toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("cerrar con cambios sin guardar pide confirmación; «Seguir editando» conserva lo escrito", async () => {
    const { user } = renderWithProviders(<CategoryList />);
    const dialog = await openCreateDialog(user);
    const input = within(dialog).getByLabelText("Nombre de la categoría");
    await user.type(input, "Ropa");

    await user.keyboard("{Escape}");
    const confirm = await screen.findByRole("alertdialog", {
      name: "¿Descartar los cambios?",
    });
    await user.click(
      within(confirm).getByRole("button", { name: "Seguir editando" }),
    );

    await waitFor(() => expect(confirm).not.toBeInTheDocument());
    expect(dialog).toBeInTheDocument();
    expect(input).toHaveValue("Ropa");
    expect(createCategory).not.toHaveBeenCalled();
  });

  it("«Descartar cambios» cierra, vacía el formulario y devuelve el foco al botón", async () => {
    const { user } = renderWithProviders(<CategoryList />);
    const dialog = await openCreateDialog(user);
    await user.type(
      within(dialog).getByLabelText("Nombre de la categoría"),
      "Ropa",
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
        screen.getByRole("button", { name: "Nueva categoría" }),
      ).toHaveFocus(),
    );

    const reopened = await openCreateDialog(user);
    expect(
      within(reopened).getByLabelText("Nombre de la categoría"),
    ).toHaveValue("");
  });

  it("guardar sin cambiar el nombre no llama al servidor ni dice que el nombre cambió", async () => {
    const { user } = renderWithProviders(<CategoryList />);
    await user.click(
      await screen.findByRole("button", { name: "Editar Suplementos" }),
    );
    const dialog = await screen.findByRole("dialog", {
      name: "Editar categoría",
    });
    const input = within(dialog).getByLabelText("Nombre de la categoría");
    await user.type(input, "  ");

    await user.click(
      within(dialog).getByRole("button", { name: "Guardar cambios" }),
    );

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(editCategory).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.info).toHaveBeenCalledWith("Sin cambios", {
      description: "La categoría conserva el mismo nombre.",
    });
  });

  it("el diálogo de desactivar describe lo mismo que el aviso de éxito", async () => {
    getCategoryById.mockResolvedValue(category);
    changeStatusCategory.mockResolvedValue({ ...category, status: false });
    const { user } = renderWithProviders(<CategoryList />);

    await chooseRowAction(user, "Suplementos", "Desactivar");
    const dialog = await screen.findByRole("alertdialog", {
      name: "Desactivar categoría",
    });
    expect(dialog).toHaveAccessibleDescription(
      "Dejará de estar disponible para clasificar productos. Los productos asociados se conservan.",
    );

    await user.click(
      within(dialog).getByRole("button", { name: /^desactivar$/i }),
    );
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Categoría desactivada", {
        description:
          "La categoría dejó de estar disponible para clasificar productos.",
      }),
    );
  });
});

describe("CategoryList - compact rows", () => {
  beforeEach(() => {
    getCategories.mockResolvedValue(catalog);
  });

  it("opens the edit form from the category name and returns the focus to it", async () => {
    const { user } = renderWithProviders(<CategoryList />);
    const nameButton = await screen.findByRole("button", { name: "Suplementos" });

    await user.click(nameButton);
    const dialog = await screen.findByRole("dialog", { name: "Editar categoría" });
    await user.keyboard("{Escape}");

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    await waitFor(() => expect(nameButton).toHaveFocus());
  });

  it("edits also from the row menu and returns the focus to its button", async () => {
    const { user } = renderWithProviders(<CategoryList />);

    const menuButton = await chooseRowAction(user, "Suplementos", "Editar");
    const dialog = await screen.findByRole("dialog", { name: "Editar categoría" });
    await user.keyboard("{Escape}");

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    await waitFor(() => expect(menuButton).toHaveFocus());
  });

  it("moves the focus to the list when the reload removes the row from the filter", async () => {
    getCategoryById.mockResolvedValue(category);
    changeStatusCategory.mockResolvedValue({ ...category, status: false });
    const { user } = renderWithProviders(<CategoryList />);
    await screen.findByRole("table");
    await user.click(within(getStatusFilter()).getByRole("button", { name: "Activas 2" }));
    let finishReload = (_categories: typeof catalog) => {};
    getCategories.mockReturnValue(new Promise((resolve) => { finishReload = resolve; }));

    await confirmDeactivation(user);
    const menuButton = await rowMenuButton("Suplementos");
    await waitFor(() => expect(menuButton).toHaveFocus());
    await act(async () => finishReload([{ ...category, status: false }, ...catalog.slice(1)]));

    await waitFor(() => expect(menuButton).not.toBeInTheDocument());
    expect(screen.getByRole("heading", { name: "Listado de categorías" })).toHaveFocus();
  });
});
