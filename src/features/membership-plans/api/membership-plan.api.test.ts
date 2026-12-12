import { beforeEach, describe, expect, it, vi } from "vitest";

const { get, post, patch } = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
}));

vi.mock("@/shared/api/http", () => ({
  http: { get, post, patch },
  getApiErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

import {
  createMembershipPlan,
  PlanResponseContractError,
} from "./membership-plan.api";

/** Plan exactly as `POST /membership-plans` answers (unused duration is null). */
const createdPlanResponse = {
  id: "plan-9",
  name: "Quincenal",
  durationDays: 15,
  durationMonths: null,
  price: 35000,
  status: true,
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("createMembershipPlan", () => {
  it("sends name, price and only the day duration, and returns the validated plan", async () => {
    post.mockResolvedValue({ data: { data: createdPlanResponse } });

    const plan = await createMembershipPlan({
      name: "Quincenal",
      price: 35000,
      durationDays: 15,
    });

    expect(post).toHaveBeenCalledWith("/membership-plans", {
      name: "Quincenal",
      price: 35000,
      durationDays: 15,
    });
    expect(plan).toEqual({
      id: "plan-9",
      name: "Quincenal",
      durationDays: 15,
      durationMonths: 0,
      price: 35000,
      status: true,
    });
  });

  it("sends only the month duration when the plan is measured in months", async () => {
    post.mockResolvedValue({
      data: {
        data: {
          ...createdPlanResponse,
          durationDays: null,
          durationMonths: 3,
        },
      },
    });

    const plan = await createMembershipPlan({
      name: "Trimestral",
      price: 120000,
      durationMonths: 3,
    });

    expect(post).toHaveBeenCalledWith("/membership-plans", {
      name: "Trimestral",
      price: 120000,
      durationMonths: 3,
    });
    expect(plan.durationDays).toBe(0);
    expect(plan.durationMonths).toBe(3);
  });

  it.each([
    ["without id", { ...createdPlanResponse, id: undefined }],
    ["with a text price", { ...createdPlanResponse, price: "35000" }],
    ["without status", { ...createdPlanResponse, status: undefined }],
    ["as null", null],
    ["without any duration", { ...createdPlanResponse, durationDays: null }],
    ["with both durations", { ...createdPlanResponse, durationMonths: 1 }],
    ["with a zero duration", { ...createdPlanResponse, durationDays: 0 }],
    ["with a zero price", { ...createdPlanResponse, price: 0 }],
  ])(
    "rejects a response %s with a contract error (never invents values)",
    async (_case, payload) => {
      post.mockResolvedValue({ data: { data: payload } });

      const attempt = createMembershipPlan({
        name: "Quincenal",
        price: 35000,
        durationDays: 15,
      });

      await expect(attempt).rejects.toBeInstanceOf(PlanResponseContractError);
      await expect(attempt).rejects.toThrow(
        /El servidor respondió con datos del plan incompletos/,
      );
    },
  );
});
