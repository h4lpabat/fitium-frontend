import { describe, expect, it } from "vitest";

import { getCurrentMembershipFilterSummary } from "./current-membership-filter-summary";

const date = new Date(2026, 11, 7);
const plans = [{ id: "plan-1", name: "mensual" }];

describe("getCurrentMembershipFilterSummary", () => {
  it("says only the date without a plan", () => {
    expect(getCurrentMembershipFilterSummary({ date, planId: "all" }, plans)).toBe(
      "07 dic 2026",
    );
  });

  it("adds the plan", () => {
    expect(
      getCurrentMembershipFilterSummary({ date, planId: "plan-1" }, plans),
    ).toBe("07 dic 2026 · Mensual");
  });

  it("does not hide a plan that is no longer in the list", () => {
    expect(getCurrentMembershipFilterSummary({ date, planId: "gone" }, plans)).toBe(
      "07 dic 2026 · Plan seleccionado",
    );
  });
});
