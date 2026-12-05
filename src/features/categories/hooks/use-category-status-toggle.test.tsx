import { renderHook } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useCategoryStatusToggle } from "./use-category-status-toggle";

const { getCategoryById, changeStatusCategory } = vi.hoisted(() => ({
  getCategoryById: vi.fn(),
  changeStatusCategory: vi.fn(),
}));

vi.mock("@/features/categories/api/category.api", () => ({
  getCategoryById,
  changeStatusCategory,
  getCategoryErrorMessage: (_error: unknown, fallback: string) =>
    `translated: ${fallback}`,
}));

function httpError(status: number) {
  const config = { method: "get", url: "/categories/cat-1", headers: new AxiosHeaders() };
  return new AxiosError("Request failed", "ERR_BAD_REQUEST", config, null, {
    status,
    statusText: "",
    headers: {},
    config,
    data: {},
  });
}

describe("useCategoryStatusToggle", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("targets the categories list query", () => {
    const { result } = renderHook(() => useCategoryStatusToggle());

    expect(result.current.queryKey).toEqual(["categories"]);
  });

  it("reads the current status from the server", async () => {
    getCategoryById.mockResolvedValue({ id: "cat-1", name: "Suplementos", status: false });
    const { result } = renderHook(() => useCategoryStatusToggle());

    await expect(result.current.getCurrentStatus("cat-1")).resolves.toBe(false);
    expect(getCategoryById).toHaveBeenCalledWith("cat-1");
  });

  it("reports a deleted category as null", async () => {
    getCategoryById.mockRejectedValue(httpError(404));
    const { result } = renderHook(() => useCategoryStatusToggle());

    await expect(result.current.getCurrentStatus("cat-1")).resolves.toBeNull();
  });

  it("propagates any other read error", async () => {
    const serverError = httpError(500);
    getCategoryById.mockRejectedValue(serverError);
    const { result } = renderHook(() => useCategoryStatusToggle());

    await expect(result.current.getCurrentStatus("cat-1")).rejects.toBe(serverError);
  });

  it("toggles through the change-status endpoint", async () => {
    changeStatusCategory.mockResolvedValue({ id: "cat-1", name: "Suplementos", status: false });
    const { result } = renderHook(() => useCategoryStatusToggle());

    await result.current.toggleStatus("cat-1");

    expect(changeStatusCategory).toHaveBeenCalledWith("cat-1");
  });

  it("translates errors with the categories translator", () => {
    const { result } = renderHook(() => useCategoryStatusToggle());

    expect(result.current.getErrorMessage(new Error("boom"), "fallback")).toBe(
      "translated: fallback",
    );
  });

  it("returns the same options on every render", () => {
    const { result, rerender } = renderHook(() => useCategoryStatusToggle());
    const firstOptions = result.current;

    rerender();

    expect(result.current).toBe(firstOptions);
  });
});
