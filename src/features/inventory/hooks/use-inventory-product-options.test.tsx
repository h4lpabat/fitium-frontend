import { QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { queryKeys } from "@/shared/api/query-keys";
import { createTestQueryClient } from "@/shared/test/render";

import { useInventoryProductOptions } from "./use-inventory-product-options";

const { getProducts } = vi.hoisted(() => ({
  getProducts: vi.fn(),
}));

vi.mock("@/features/products/api/product.api", () => ({ getProducts }));

function buildProduct(id: string, name: string) {
  return {
    id,
    name,
    price: 1000,
    stock: 1,
    isActive: true,
    category: { id: "cat-1", name: "Suplementos" },
  };
}

function renderProductOptions() {
  const queryClient = createTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const rendered = renderHook(() => useInventoryProductOptions(), { wrapper });
  return { ...rendered, queryClient };
}

describe("useInventoryProductOptions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("is loading with no products while the request is pending", () => {
    getProducts.mockImplementation(() => new Promise(() => {}));
    const { result } = renderProductOptions();

    expect(result.current.isLoadingProducts).toBe(true);
    expect(result.current.products).toEqual([]);
    expect(result.current.productsById.size).toBe(0);
  });

  it("sorts the products by name in Spanish and indexes them by id", async () => {
    const zinc = buildProduct("prod-3", "Zinc");
    const creatine = buildProduct("prod-1", "creatina");
    const amino = buildProduct("prod-2", "Ácido fólico");
    getProducts.mockResolvedValue([zinc, creatine, amino]);
    const { result, queryClient } = renderProductOptions();

    await waitFor(() => expect(result.current.isLoadingProducts).toBe(false));

    expect(result.current.products.map((product) => product.name)).toEqual([
      "Ácido fólico",
      "creatina",
      "Zinc",
    ]);
    expect(result.current.productsById.get("prod-3")).toEqual(zinc);
    expect(queryClient.getQueryData(queryKeys.products.all)).toEqual([
      zinc,
      creatine,
      amino,
    ]);
  });

  it("does not retry a failed request and leaves the list empty", async () => {
    getProducts.mockRejectedValue(new Error("sin red"));
    const { result } = renderProductOptions();

    await waitFor(() => expect(result.current.isLoadingProducts).toBe(false));
    expect(getProducts).toHaveBeenCalledTimes(1);
    expect(result.current.products).toEqual([]);
  });
});
