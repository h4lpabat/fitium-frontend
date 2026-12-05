import { screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/shared/test/render";
import { PRODUCTS_QUERY_KEY } from "@/features/products/types/product.type";

import { Products } from "./products-page";

const { getProducts, getProductById, changeProductStatus, getCategories, toast } =
  vi.hoisted(() => ({
    getProducts: vi.fn(),
    getProductById: vi.fn(),
    changeProductStatus: vi.fn(),
    getCategories: vi.fn(),
    toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
  }));

vi.mock("@/features/products/api/product.api", () => ({
  getProducts,
  getProductById,
  changeProductStatus,
  createProduct: vi.fn(),
  updateProduct: vi.fn(),
  getProductErrorMessage: (_e: unknown, fallback: string) => fallback,
}));

vi.mock("@/features/categories/api/category.api", () => ({
  getCategories,
}));

vi.mock("@/features/inventory/api/inventory.api", () => ({
  createInventoryAdjustment: vi.fn(),
  createInventoryEntry: vi.fn(),
  getInventoryErrorMessage: (_e: unknown, fallback: string) => fallback,
}));

vi.mock("sonner", async (importOriginal) => ({
  ...(await importOriginal<typeof import("sonner")>()),
  toast,
}));

const product = {
  id: "prod-1",
  name: "Proteína whey",
  price: 120000,
  stock: 10,
  isActive: true,
  category: { id: "cat-1", name: "Suplementos" },
};

async function openMenu(user: ReturnType<typeof renderWithProviders>["user"]) {
  await user.click(
    await screen.findByRole("button", { name: /acciones para proteína whey/i }),
  );
  return screen.findByRole("menuitem", { name: /desactivar producto/i });
}

async function confirmDeactivation(
  user: ReturnType<typeof renderWithProviders>["user"],
) {
  await user.click(await openMenu(user));
  const dialog = await screen.findByRole("alertdialog");
  await user.click(screen.getByRole("button", { name: /^desactivar$/i }));
  return dialog;
}

describe("Products - cambio de estado seguro", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getProducts.mockResolvedValue([product]);
    getCategories.mockResolvedValue([]);
    changeProductStatus.mockResolvedValue({
      ...product,
      isActive: false,
      categoryId: "cat-1",
    });
  });

  it("si el producto ya estaba desactivado no envía el cambio y avisa", async () => {
    getProductById.mockResolvedValue({
      ...product,
      isActive: false,
      categoryId: "cat-1",
    });
    const { user } = renderWithProviders(<Products />);

    const dialog = await confirmDeactivation(user);

    await waitFor(() =>
      expect(toast.info).toHaveBeenCalledWith(
        "Este producto ya estaba desactivado",
        expect.anything(),
      ),
    );
    // No afirma quién lo cambió (puede haber sido el propio usuario).
    expect(toast.info.mock.calls[0][1].description).not.toMatch(/alguien/i);
    expect(changeProductStatus).not.toHaveBeenCalled();
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(getProducts.mock.calls.length).toBeGreaterThanOrEqual(2);
  });

  it("si el estado coincide con lo que se ve, envía el cambio una vez", async () => {
    getProductById.mockResolvedValue({ ...product, categoryId: "cat-1" });
    const { user } = renderWithProviders(<Products />);

    await confirmDeactivation(user);

    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    expect(getProductById).toHaveBeenCalledWith("prod-1");
    expect(changeProductStatus).toHaveBeenCalledTimes(1);
    expect(changeProductStatus).toHaveBeenCalledWith("prod-1");
  });

  it("mientras la lista se recarga, la acción de cambiar estado está deshabilitada", async () => {
    const { user, queryClient } = renderWithProviders(<Products />);
    await screen.findByRole("button", { name: /acciones para proteína whey/i });

    getProducts.mockReturnValue(new Promise(() => {}));
    void queryClient.invalidateQueries({ queryKey: PRODUCTS_QUERY_KEY });

    const item = await openMenu(user);
    expect(item).toHaveAttribute("aria-disabled", "true");
  });
});
