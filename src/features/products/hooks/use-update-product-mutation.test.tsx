import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ProductWithCategoryRow } from "@/features/products/types/product.type";
import { createTestQueryClient } from "@/shared/test/render";

import { useUpdateProductMutation } from "./use-update-product-mutation";

const { updateProduct } = vi.hoisted(() => ({ updateProduct: vi.fn() }));

vi.mock("@/features/products/api/product.api", () => ({
  updateProduct,
  getProductErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() },
}));

const existingProduct: ProductWithCategoryRow = {
  id: "prod-1",
  name: "Proteína whey",
  price: 45000,
  stock: 3,
  isActive: true,
  category: { id: "cat-1", name: "Suplementos" },
};

const editedValues = { categoryId: "cat-2", name: "Guantes", price: 30000 };

function renderUpdateMutation(product: ProductWithCategoryRow | null) {
  const queryClient = createTestQueryClient();
  const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");
  const onUpdated = vi.fn();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(
    () => useUpdateProductMutation({ product, onUpdated }),
    { wrapper },
  );
  return { result, onUpdated, invalidateQueries };
}

describe("useUpdateProductMutation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("updates the given product, shows the success toast, refreshes the list and notifies", async () => {
    updateProduct.mockResolvedValue({ ...existingProduct, ...editedValues });
    const { result, onUpdated, invalidateQueries } =
      renderUpdateMutation(existingProduct);

    act(() => result.current.mutate(editedValues));

    await waitFor(() => expect(onUpdated).toHaveBeenCalledTimes(1));
    expect(updateProduct).toHaveBeenCalledWith("prod-1", editedValues);
    expect(toast.success).toHaveBeenCalledWith("Producto actualizado", {
      description: 'Los cambios de «Guantes» se guardaron correctamente.',
    });
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["products"] });
  });

  it("fails inline without calling the server when there is no product", async () => {
    const { result, onUpdated } = renderUpdateMutation(null);

    act(() => result.current.mutate(editedValues));

    await waitFor(() =>
      expect(result.current.errorMessage).toBe(
        "Revisa los datos e inténtalo de nuevo.",
      ),
    );
    expect(updateProduct).not.toHaveBeenCalled();
    expect(onUpdated).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });
});
