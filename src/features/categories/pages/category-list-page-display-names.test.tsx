import { screen, waitFor, within } from "@testing-library/react";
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
  getCategoryErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

vi.mock("sonner", async (importOriginal) => ({
  ...(await importOriginal<typeof import("sonner")>()),
  toast,
}));

type User = ReturnType<typeof renderWithProviders>["user"];

const supplementsCategory = { id: "cat-1", name: "SUPLEMENTOS", status: true };
const catalog = [
  supplementsCategory,
  { id: "cat-2", name: "CrossFit", status: false },
  { id: "cat-3", name: "Ropa Deportiva", status: true },
];

beforeEach(() => {
  vi.clearAllMocks();
  getCategories.mockResolvedValue(catalog);
});

async function openEditDialog(user: User) {
  await user.click(
    await screen.findByRole("button", { name: "Editar Suplementos" }),
  );
  return screen.findByRole("dialog", { name: "Editar categoría" });
}

async function openCreateDialog(user: User) {
  await user.click(
    await screen.findByRole("button", { name: "Nueva categoría" }),
  );
  return screen.findByRole("dialog", { name: "Nueva categoría" });
}

describe("CategoryList - display names", () => {
  it("shows single-case names in sentence case in the table and row actions", async () => {
    renderWithProviders(<CategoryList />);

    const table = await screen.findByRole("table");
    expect(within(table).getByText("Suplementos")).toBeInTheDocument();
    expect(within(table).queryByText("SUPLEMENTOS")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Editar Suplementos" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Más acciones para Suplementos" }),
    ).toBeInTheDocument();
  });

  it("keeps «CrossFit» as typed and shows «Ropa Deportiva» in sentence case", async () => {
    renderWithProviders(<CategoryList />);

    const table = await screen.findByRole("table");
    expect(within(table).getByText("CrossFit")).toBeInTheDocument();
    expect(within(table).getByText("Ropa deportiva")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Más acciones para CrossFit" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Editar Ropa deportiva" })).toBeInTheDocument();
  });

  it("quotes the formatted name in the status toggle confirmation", async () => {
    const { user } = renderWithProviders(<CategoryList />);

    await user.click(
      await screen.findByRole("button", { name: "Más acciones para Suplementos" }),
    );
    await user.click(await screen.findByRole("menuitem", { name: "Desactivar" }));
    const dialog = await screen.findByRole("alertdialog", {
      name: "Desactivar categoría",
    });

    expect(dialog).toHaveTextContent(
      "¿Seguro que deseas desactivar la categoría «Suplementos»?",
    );
  });

  it("still finds a single-case name when searching in lowercase", async () => {
    const { user } = renderWithProviders(<CategoryList />);
    const table = await screen.findByRole("table");

    await user.type(
      screen.getByRole("textbox", { name: "Buscar categorías" }),
      "suplementos",
    );

    await waitFor(() =>
      expect(within(table).queryByText("CrossFit")).not.toBeInTheDocument(),
    );
    expect(within(table).getByText("Suplementos")).toBeInTheDocument();
  });
});

describe("CategoryList - display names in forms and toasts", () => {
  it("opens the edit dialog with the raw stored name in the input", async () => {
    const { user } = renderWithProviders(<CategoryList />);
    const dialog = await openEditDialog(user);

    expect(within(dialog).getByLabelText("Nombre de la categoría")).toHaveValue(
      "SUPLEMENTOS",
    );
  });

  it("still detects an unchanged single-case name as no change", async () => {
    const { user } = renderWithProviders(<CategoryList />);
    const dialog = await openEditDialog(user);

    await user.type(within(dialog).getByLabelText("Nombre de la categoría"), " ");
    await user.click(
      within(dialog).getByRole("button", { name: "Guardar cambios" }),
    );

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(editCategory).not.toHaveBeenCalled();
    expect(toast.info).toHaveBeenCalledWith("Sin cambios", {
      description: "La categoría conserva el mismo nombre.",
    });
  });

  it("sends the typed name on create and quotes the formatted name in the toast", async () => {
    createCategory.mockResolvedValue({ id: "cat-9", name: "BEBIDAS", status: true });
    const { user } = renderWithProviders(<CategoryList />);
    const dialog = await openCreateDialog(user);

    await user.type(within(dialog).getByLabelText("Nombre de la categoría"), "BEBIDAS");
    await user.click(
      within(dialog).getByRole("button", { name: "Guardar categoría" }),
    );

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(createCategory).toHaveBeenCalledWith("BEBIDAS");
    expect(toast.success).toHaveBeenCalledWith("Categoría creada", {
      description: "«Bebidas» ya está disponible para clasificar productos.",
    });
  });

  it("sends the typed name on edit and quotes the formatted name in the toast", async () => {
    editCategory.mockResolvedValue({ ...supplementsCategory, name: "PROTEÍNAS" });
    const { user } = renderWithProviders(<CategoryList />);
    const dialog = await openEditDialog(user);

    const input = within(dialog).getByLabelText("Nombre de la categoría");
    await user.clear(input);
    await user.type(input, "PROTEÍNAS");
    await user.click(
      within(dialog).getByRole("button", { name: "Guardar cambios" }),
    );

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(editCategory).toHaveBeenCalledWith("cat-1", "PROTEÍNAS");
    expect(toast.success).toHaveBeenCalledWith("Categoría actualizada", {
      description: "El nombre se cambió a «Proteínas».",
    });
  });

  it("saves a case-only edit instead of treating it as no change", async () => {
    editCategory.mockResolvedValue({ ...supplementsCategory, name: "Suplementos" });
    const { user } = renderWithProviders(<CategoryList />);
    const dialog = await openEditDialog(user);

    const input = within(dialog).getByLabelText("Nombre de la categoría");
    await user.clear(input);
    await user.type(input, "Suplementos");
    await user.click(within(dialog).getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(editCategory).toHaveBeenCalledWith("cat-1", "Suplementos");
    expect(toast.info).not.toHaveBeenCalled();
  });
});
