import { describe, expect, it } from "vitest";

import type { MembershipPlan } from "../types/membership-plan";
import { checkAttemptInList, isSameRequest } from "./plan-attempt";

const knownMonthly: MembershipPlan = {
  id: "plan-1",
  name: "Mensual",
  price: 50000,
  status: true,
  durationDays: 0,
  durationMonths: 1,
};

const newBiweekly: MembershipPlan = {
  id: "plan-9",
  name: "Quincenal",
  price: 35000,
  status: true,
  durationDays: 15,
  durationMonths: 0,
};

const attempt = {
  request: { name: "Quincenal", price: 35000, durationDays: 15 },
  knownPlanIds: ["plan-1"],
};

describe("checkAttemptInList", () => {
  it("is «created» when a new plan matches name (any case), price and duration", () => {
    expect(
      checkAttemptInList([knownMonthly, { ...newBiweekly, name: "quincenal" }], attempt),
    ).toBe("created");
  });

  it("is «not-found» when no plan has that name", () => {
    expect(checkAttemptInList([knownMonthly], attempt)).toBe("not-found");
  });

  it.each([
    ["another price", { ...newBiweekly, price: 70000 }],
    ["months instead of days", { ...newBiweekly, durationDays: 0, durationMonths: 15 }],
    ["another number of days", { ...newBiweekly, durationDays: 30 }],
  ])("is «name-taken» when the new same-name plan has %s", (_case, plan) => {
    expect(checkAttemptInList([knownMonthly, plan], attempt)).toBe("name-taken");
  });

  it("never counts a plan that already existed when the attempt was sent", () => {
    expect(
      checkAttemptInList([knownMonthly, newBiweekly], {
        ...attempt,
        knownPlanIds: ["plan-1", "plan-9"],
      }),
    ).toBe("name-taken");
  });
});

describe("isSameRequest", () => {
  const request = { name: "Quincenal", price: 35000, durationDays: 15 };

  it("ignores case and spacing in the name", () => {
    expect(isSameRequest(request, { ...request, name: " quincenal " })).toBe(true);
  });

  it.each([
    ["name", { ...request, name: "Quincenal Plus" }],
    ["price", { ...request, price: 36000 }],
    ["duration", { name: "Quincenal", price: 35000, durationMonths: 15 }],
  ])("differs when the %s changed", (_field, other) => {
    expect(isSameRequest(request, other)).toBe(false);
  });
});
