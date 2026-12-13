import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createTestQueryClient } from "@/shared/test/render";

import { useCategoryListPage } from "./use-category-list-page";

const { getCategories } = vi.hoisted(() => ({ getCategories: vi.fn() }));

vi.mock("@/features/categories/api/category.api", () => ({
  getCategories,
  getCategoryErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

const supplements = { id: "cat-1", name: "Suplementos", status: true };
const accessories = { id: "cat-2", name: "Accesorios", status: false };

function renderListPage() {
  const queryClient = createTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(() => useCategoryListPage(), { wrapper });
}

describe("useCategoryListPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getCategories.mockResolvedValue([supplements, accessories]);
  });

  it("loads the categories and starts with every dialog closed", async () => {
    const { result } = renderListPage();

    await waitFor(() =>
      expect(result.current.categoriesQuery.data).toEqual([supplements, accessories]),
    );
    expect(result.current.openDialog).toBeNull();
    expect(result.current.selectedCategory).toBeNull();
    expect(result.current.statusItem).toBeNull();
  });

  it("opens the create dialog", () => {
    const { result } = renderListPage();

    act(() => result.current.openCreateDialog());

    expect(result.current.openDialog).toBe("create");
  });

  it("opens the edit dialog for a row and remembers its trigger", () => {
    const { result } = renderListPage();
    const editButton = document.createElement("button");

    act(() => result.current.tableMeta.onEdit(supplements, editButton));

    expect(result.current.openDialog).toBe("edit");
    expect(result.current.selectedCategory).toEqual(supplements);
    expect(result.current.getRowTrigger()).toBe(editButton);
  });

  it("opens the status dialog with the row mapped to a toggle item", () => {
    const { result } = renderListPage();
    const statusButton = document.createElement("button");

    act(() => result.current.tableMeta.onToggleStatus(accessories, statusButton));

    expect(result.current.openDialog).toBe("status");
    expect(result.current.statusItem).toEqual({
      id: "cat-2",
      name: "«Accesorios»",
      active: false,
    });
    expect(result.current.getRowTrigger()).toBe(statusButton);
  });

  it("closes a dialog but keeps the selected category for the exit animation", () => {
    const { result } = renderListPage();

    act(() =>
      result.current.tableMeta.onEdit(supplements, document.createElement("button")),
    );
    act(() => result.current.getDialogOpenChangeHandler("edit")(false));

    expect(result.current.openDialog).toBeNull();
    expect(result.current.selectedCategory).toEqual(supplements);
  });

  it("keeps the table actions stable across renders", () => {
    const { result, rerender } = renderListPage();
    const firstTableMeta = result.current.tableMeta;

    rerender();

    expect(result.current.tableMeta).toBe(firstTableMeta);
  });

  it("explains load errors with the connection fallback", () => {
    const { result } = renderListPage();

    expect(result.current.getLoadErrorMessage(new Error("offline"))).toBe(
      "Revisa tu conexión e inténtalo de nuevo.",
    );
  });
});
