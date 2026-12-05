import { describe, expect, it, vi } from "vitest";

import { getInventoryMovementErrorMessage } from "./get-inventory-movement-error-message";

vi.mock("@/features/inventory/api/inventory.api", () => ({
  getInventoryErrorMessage: (_error: unknown, fallback: string) =>
    `translated: ${fallback}`,
}));

describe("getInventoryMovementErrorMessage", () => {
  it("translates a movements load error with the connection fallback", () => {
    expect(getInventoryMovementErrorMessage(new Error("network down"))).toBe(
      "translated: Revisa tu conexión e inténtalo de nuevo.",
    );
  });
});
