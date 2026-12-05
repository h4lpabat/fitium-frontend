import { describe, expect, it, vi } from "vitest";

import { getProductListErrorMessage } from "./get-product-list-error-message";

vi.mock("@/features/products/api/product.api", () => ({
  getProductErrorMessage: (_error: unknown, fallback: string) =>
    `translated: ${fallback}`,
}));

describe("getProductListErrorMessage", () => {
  it("translates a list load error with the connection fallback", () => {
    expect(getProductListErrorMessage(new Error("network down"))).toBe(
      "translated: Revisa tu conexión e inténtalo de nuevo.",
    );
  });
});
