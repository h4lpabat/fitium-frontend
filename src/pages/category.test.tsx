import { screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test/render";

import { CategoryList } from "./category";

const { getCategories, getCategoryById, changeStatusCategory, toast } =
  vi.hoisted(() => ({
    getCategories: vi.fn(),
    getCategoryById: vi.fn(),
    changeStatusCategory: vi.fn(),
    toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
  }));

vi.mock("@/api/category.api", () => ({
  getCategories,
  getCategoryById,
  changeStatusCategory,
  createCategory: vi.fn(),
  editCategory: vi.fn(),
  getCategoryErrorMessage: (_e: unknown, fallback: string) => fallback,
}));

vi.mock("sonner", async (importOriginal) => ({
  ...(await importOriginal<typeof import("sonner")>()),
  toast,
}));

const category = { id: "cat-1", name: "Suplementos", status: true };

async function confirmDeactivation(
  user: ReturnType<typeof renderWithProviders>["user"],
) {
  await user.click(
    await screen.findByRole("button", { name: "Desactivar Suplementos" }),
  );
  const dialog = await screen.findByRole("alertdialog");
  await user.click(
    screen.getByRole("button", { name: /^desactivar$/i }),
  );
  return dialog;
}

describe("CategoryList - cambio de estado seguro", () => {
  beforeEach(() => {
    vi.clearAllMocks();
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
    expect(changeStatusCategory).not.toHaveBeenCalled();
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(getCategories.mock.calls.length).toBeGreaterThanOrEqual(2);
  });

  it("si el estado coincide con lo que se ve, envía el cambio una vez", async () => {
    getCategoryById.mockResolvedValue(category);
    const { user } = renderWithProviders(<CategoryList />);

    await confirmDeactivation(user);

    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    expect(getCategoryById).toHaveBeenCalledWith("cat-1");
    expect(changeStatusCategory).toHaveBeenCalledTimes(1);
    expect(changeStatusCategory).toHaveBeenCalledWith("cat-1");
  });

  it("mientras la lista se recarga, la acción de cambiar estado está deshabilitada", async () => {
    const { queryClient } = renderWithProviders(<CategoryList />);
    const button = await screen.findByRole("button", {
      name: "Desactivar Suplementos",
    });
    expect(button).toBeEnabled();

    getCategories.mockReturnValue(new Promise(() => {}));
    void queryClient.invalidateQueries({ queryKey: ["categories"] });

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Desactivar Suplementos" }),
      ).toBeDisabled(),
    );
  });
});
