import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Category } from "@/features/categories/types/category";
import { createTestQueryClient } from "@/shared/test/render";

import { useSaveCategoryMutation } from "./use-save-category-mutation";

const { createCategory, editCategory } = vi.hoisted(() => ({
  createCategory: vi.fn(),
  editCategory: vi.fn(),
}));

vi.mock("@/features/categories/api/category.api", () => ({
  createCategory,
  editCategory,
  getCategoryErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() },
}));

const existingCategory: Category = {
  id: "cat-1",
  name: "Suplementos",
  status: true,
};

function renderSaveMutation(
  mode: "create" | "edit",
  category: Category | null = null,
) {
  const queryClient = createTestQueryClient();
  const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");
  const onSaved = vi.fn();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(
    () => useSaveCategoryMutation({ mode, category, onSaved }),
    { wrapper },
  );
  return { result, onSaved, invalidateQueries };
}

describe("useSaveCategoryMutation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates the category, shows the success toast, refreshes the list and notifies", async () => {
    createCategory.mockResolvedValue({ id: "cat-9", name: "Bebidas", status: true });
    const { result, onSaved, invalidateQueries } = renderSaveMutation("create");

    act(() => result.current.mutate({ name: "Bebidas" }));

    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(createCategory).toHaveBeenCalledWith("Bebidas");
    expect(editCategory).not.toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledWith("Categoría creada", {
      description: "«Bebidas» ya está disponible para clasificar productos.",
    });
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["categories"] });
  });

  it("edits the given category with the new name", async () => {
    editCategory.mockResolvedValue({ ...existingCategory, name: "Proteínas" });
    const { result, onSaved } = renderSaveMutation("edit", existingCategory);

    act(() => result.current.mutate({ name: "Proteínas" }));

    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(editCategory).toHaveBeenCalledWith("cat-1", "Proteínas");
    expect(createCategory).not.toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledWith("Categoría actualizada", {
      description: "El nombre se cambió a «Proteínas».",
    });
  });

  it("keeps the create error inline without a toast and does not notify", async () => {
    createCategory.mockRejectedValue(new Error("conflict"));
    const { result, onSaved } = renderSaveMutation("create");

    act(() => result.current.mutate({ name: "Bebidas" }));

    await waitFor(() =>
      expect(result.current.errorMessage).toBe(
        "Revisa los datos e inténtalo de nuevo.",
      ),
    );
    expect(onSaved).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("fails without calling the server when editing with no category", async () => {
    const { result, onSaved } = renderSaveMutation("edit", null);

    act(() => result.current.mutate({ name: "Proteínas" }));

    await waitFor(() =>
      expect(result.current.errorMessage).toBe(
        "Revisa el nombre e inténtalo de nuevo.",
      ),
    );
    expect(editCategory).not.toHaveBeenCalled();
    expect(onSaved).not.toHaveBeenCalled();
  });
});
