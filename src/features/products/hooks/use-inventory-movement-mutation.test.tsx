import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { InventoryMovementMode } from "@/features/products/types/inventory-movement-form";
import type { ProductWithCategoryRow } from "@/features/products/types/product.type";
import { createTestQueryClient } from "@/shared/test/render";

import { useInventoryMovementMutation } from "./use-inventory-movement-mutation";

const { createInventoryAdjustment, createInventoryEntry } = vi.hoisted(() => ({
  createInventoryAdjustment: vi.fn(),
  createInventoryEntry: vi.fn(),
}));

vi.mock("@/features/inventory/api/inventory.api", () => ({
  createInventoryAdjustment,
  createInventoryEntry,
  getInventoryErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() },
}));

const selectedProduct: ProductWithCategoryRow = {
  id: "prod-1",
  name: "Proteína whey",
  price: 45000,
  stock: 3,
  isActive: true,
  category: { id: "cat-1", name: "Suplementos" },
};

function renderMovementMutation(
  mode: InventoryMovementMode,
  product: ProductWithCategoryRow | null = selectedProduct,
) {
  const queryClient = createTestQueryClient();
  const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");
  const onSaved = vi.fn();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(
    () => useInventoryMovementMutation({ mode, product, onSaved }),
    { wrapper },
  );
  return { result, onSaved, invalidateQueries };
}

describe("useInventoryMovementMutation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("registers an entry with the quantity to add", async () => {
    createInventoryEntry.mockResolvedValue({ id: "mov-1" });
    const { result, onSaved, invalidateQueries } = renderMovementMutation("entry");

    act(() => result.current.mutate({ quantity: 4 }));

    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(createInventoryEntry).toHaveBeenCalledWith({
      productId: "prod-1",
      quantity: 4,
    });
    expect(createInventoryAdjustment).not.toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledWith("Entrada registrada", {
      description: 'Se agregaron 4 unidades a "Proteína whey".',
    });
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["products"] });
  });

  it("registers an adjustment with the final stock", async () => {
    createInventoryAdjustment.mockResolvedValue({ id: "mov-2" });
    const { result, onSaved } = renderMovementMutation("adjustment");

    act(() => result.current.mutate({ quantity: 1 }));

    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(createInventoryAdjustment).toHaveBeenCalledWith({
      productId: "prod-1",
      targetStock: 1,
    });
    expect(createInventoryEntry).not.toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledWith("Inventario ajustado", {
      description: 'El stock de "Proteína whey" quedó en 1 unidad.',
    });
  });

  it("keeps the error inline with the mode fallback and does not notify", async () => {
    createInventoryAdjustment.mockRejectedValue(new Error("boom"));
    const { result, onSaved } = renderMovementMutation("adjustment");

    act(() => result.current.mutate({ quantity: 0 }));

    await waitFor(() =>
      expect(result.current.errorMessage).toBe(
        "Revisa el stock e inténtalo de nuevo.",
      ),
    );
    expect(onSaved).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("fails without calling the server when there is no product", async () => {
    const { result, onSaved } = renderMovementMutation("entry", null);

    act(() => result.current.mutate({ quantity: 2 }));

    await waitFor(() =>
      expect(result.current.errorMessage).toBe(
        "Revisa la cantidad e inténtalo de nuevo.",
      ),
    );
    expect(createInventoryEntry).not.toHaveBeenCalled();
    expect(onSaved).not.toHaveBeenCalled();
  });
});
