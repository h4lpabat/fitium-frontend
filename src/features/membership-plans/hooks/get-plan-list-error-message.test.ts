import { describe, expect, it, vi } from "vitest";

import { getPlanListErrorMessage } from "./get-plan-list-error-message";

vi.mock("@/features/membership-plans/api/membership-plan.api", () => ({
  getPlanErrorMessage: (_error: unknown, fallback: string) =>
    `translated: ${fallback}`,
}));

describe("getPlanListErrorMessage", () => {
  it("translates a list load error with the connection fallback", () => {
    expect(getPlanListErrorMessage(new Error("red caída"))).toBe(
      "translated: Revisa tu conexión e inténtalo de nuevo.",
    );
  });
});
