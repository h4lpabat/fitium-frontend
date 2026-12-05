import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createTestQueryClient } from "@/shared/test/render";

import { useProductCategories } from "./use-product-categories";

const { getCategories } = vi.hoisted(() => ({ getCategories: vi.fn() }));

vi.mock("@/features/categories/api/category.api", () => ({ getCategories }));

const activeCategory = { id: "cat-1", name: "Suplementos", status: true };
const inactiveCategory = { id: "cat-2", name: "Ropa", status: false };

function renderProductCategories(
  queryClient: QueryClient = createTestQueryClient(),
) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(() => useProductCategories(), { wrapper });
}

describe("useProductCategories", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("reports the first load as loading with no categories", () => {
    getCategories.mockReturnValue(new Promise(() => {}));
    const { result } = renderProductCategories();

    expect(result.current.categories).toEqual([]);
    expect(result.current.activeCategories).toEqual([]);
    expect(result.current.categoriesStatus).toMatchObject({
      isLoading: true,
      isError: false,
    });
  });

  it("exposes every category and only the active ones separately", async () => {
    getCategories.mockResolvedValue([activeCategory, inactiveCategory]);
    const { result } = renderProductCategories();

    await waitFor(() =>
      expect(result.current.categories).toEqual([
        activeCategory,
        inactiveCategory,
      ]),
    );
    expect(result.current.activeCategories).toEqual([activeCategory]);
    expect(result.current.categoriesStatus).toMatchObject({
      isLoading: false,
      isError: false,
    });
  });

  it("reports an error only when there are no cached categories", async () => {
    getCategories.mockRejectedValue(new Error("network"));
    const { result } = renderProductCategories();

    await waitFor(() =>
      expect(result.current.categoriesStatus.isError).toBe(true),
    );
    expect(result.current.categoriesStatus.isLoading).toBe(false);
  });

  it("keeps using cached categories when a background reload fails", async () => {
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(["categories"], [activeCategory]);
    getCategories.mockRejectedValue(new Error("network"));
    const { result } = renderProductCategories(queryClient);

    await waitFor(() => expect(getCategories).toHaveBeenCalled());
    await waitFor(() =>
      expect(result.current.categoriesStatus.isRetrying).toBe(false),
    );
    expect(result.current.categoriesStatus.isError).toBe(false);
    expect(result.current.activeCategories).toEqual([activeCategory]);
  });

  it("retries the categories request on demand", async () => {
    getCategories.mockRejectedValueOnce(new Error("network"));
    const { result } = renderProductCategories();
    await waitFor(() =>
      expect(result.current.categoriesStatus.isError).toBe(true),
    );

    getCategories.mockResolvedValueOnce([activeCategory]);
    await act(async () => {
      await result.current.categoriesStatus.onRetry();
    });

    await waitFor(() =>
      expect(result.current.activeCategories).toEqual([activeCategory]),
    );
    expect(result.current.categoriesStatus.isError).toBe(false);
  });
});
