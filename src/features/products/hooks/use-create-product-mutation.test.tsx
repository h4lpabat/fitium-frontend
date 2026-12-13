import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createTestQueryClient } from "@/shared/test/render";

import { useCreateProductMutation } from "./use-create-product-mutation";

const { createProduct } = vi.hoisted(() => ({ createProduct: vi.fn() }));

vi.mock("@/features/products/api/product.api", () => ({
  createProduct,
  getProductErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() },
}));

const newProductValues = {
  categoryId: "cat-1",
  name: "Proteína whey",
  price: 45000,
  stock: 3,
};

function renderCreateMutation() {
  const queryClient = createTestQueryClient();
  const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");
  const onCreated = vi.fn();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useCreateProductMutation({ onCreated }), {
    wrapper,
  });
  return { result, onCreated, invalidateQueries };
}

describe("useCreateProductMutation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates the product, shows the success toast, refreshes the list and notifies", async () => {
    createProduct.mockResolvedValue({ id: "prod-9", ...newProductValues });
    const { result, onCreated, invalidateQueries } = renderCreateMutation();

    act(() => result.current.mutate(newProductValues));

    await waitFor(() => expect(onCreated).toHaveBeenCalledTimes(1));
    expect(createProduct).toHaveBeenCalledWith(newProductValues);
    expect(toast.success).toHaveBeenCalledWith("Producto creado", {
      description: '«Proteína whey» se agregó al inventario.',
    });
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["products"] });
  });

  it("keeps the error inline without a toast and does not notify", async () => {
    createProduct.mockRejectedValue(new Error("conflict"));
    const { result, onCreated } = renderCreateMutation();

    act(() => result.current.mutate(newProductValues));

    await waitFor(() =>
      expect(result.current.errorMessage).toBe(
        "Revisa los datos e inténtalo de nuevo.",
      ),
    );
    expect(onCreated).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });
});
