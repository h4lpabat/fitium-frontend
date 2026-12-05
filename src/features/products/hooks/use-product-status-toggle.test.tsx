import { renderHook } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useProductStatusToggle } from "./use-product-status-toggle";

const { getProductById, changeProductStatus } = vi.hoisted(() => ({
  getProductById: vi.fn(),
  changeProductStatus: vi.fn(),
}));

vi.mock("@/features/products/api/product.api", () => ({
  getProductById,
  changeProductStatus,
  getProductErrorMessage: (_error: unknown, fallback: string) =>
    `translated: ${fallback}`,
}));

function httpError(status: number) {
  const config = {
    method: "get",
    url: "/products/prod-1",
    headers: new AxiosHeaders(),
  };
  return new AxiosError("Request failed", "ERR_BAD_REQUEST", config, null, {
    status,
    statusText: "",
    headers: {},
    config,
    data: {},
  });
}

describe("useProductStatusToggle", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("targets the products list query", () => {
    const { result } = renderHook(() => useProductStatusToggle());

    expect(result.current.queryKey).toEqual(["products"]);
  });

  it("reads the current status from the server", async () => {
    getProductById.mockResolvedValue({ id: "prod-1", isActive: false });
    const { result } = renderHook(() => useProductStatusToggle());

    await expect(result.current.getCurrentStatus("prod-1")).resolves.toBe(false);
    expect(getProductById).toHaveBeenCalledWith("prod-1");
  });

  it("reports a deleted product as null", async () => {
    getProductById.mockRejectedValue(httpError(404));
    const { result } = renderHook(() => useProductStatusToggle());

    await expect(result.current.getCurrentStatus("prod-1")).resolves.toBeNull();
  });

  it("propagates any other read error", async () => {
    const serverError = httpError(500);
    getProductById.mockRejectedValue(serverError);
    const { result } = renderHook(() => useProductStatusToggle());

    await expect(result.current.getCurrentStatus("prod-1")).rejects.toBe(
      serverError,
    );
  });

  it("toggles through the change-status endpoint", async () => {
    changeProductStatus.mockResolvedValue({ id: "prod-1", isActive: false });
    const { result } = renderHook(() => useProductStatusToggle());

    await result.current.toggleStatus("prod-1");

    expect(changeProductStatus).toHaveBeenCalledWith("prod-1");
  });

  it("translates errors with the products translator", () => {
    const { result } = renderHook(() => useProductStatusToggle());

    expect(result.current.getErrorMessage(new Error("boom"), "fallback")).toBe(
      "translated: fallback",
    );
  });

  it("returns the same options on every render", () => {
    const { result, rerender } = renderHook(() => useProductStatusToggle());
    const firstOptions = result.current;

    rerender();

    expect(result.current).toBe(firstOptions);
  });
});
