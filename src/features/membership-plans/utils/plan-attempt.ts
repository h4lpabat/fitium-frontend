import type { CreatePlanRequest, MembershipPlan } from "../types/membership-plan";
import { toComparableName } from "../types/plan-create-form";

/** A create request whose outcome may be unknown, plus what existed before it. */
export type PlanCreateAttempt = {
  request: CreatePlanRequest;
  /** Ids listed when the request was sent: none of them can be the new plan. */
  knownPlanIds: readonly string[];
};

/**
 * - `created`: a plan that did not exist before matches name, price and duration.
 * - `name-taken`: a plan with that name exists but it is not this attempt.
 * - `not-found`: no plan has that name.
 */
export type AttemptCheckResult = "created" | "name-taken" | "not-found";

function matchesRequest(plan: MembershipPlan, request: CreatePlanRequest) {
  return (
    plan.price === request.price &&
    plan.durationDays === (request.durationDays ?? 0) &&
    plan.durationMonths === (request.durationMonths ?? 0)
  );
}

/** Decides from a fresh plan list whether the attempt was saved. */
export function checkAttemptInList(
  plans: readonly MembershipPlan[],
  { request, knownPlanIds }: PlanCreateAttempt,
): AttemptCheckResult {
  const wantedName = toComparableName(request.name);
  const sameName = plans.filter(
    (plan) => toComparableName(plan.name) === wantedName,
  );

  if (sameName.length === 0) {
    return "not-found";
  }

  const isOurs = sameName.some(
    (plan) => !knownPlanIds.includes(plan.id) && matchesRequest(plan, request),
  );
  return isOurs ? "created" : "name-taken";
}

/** Same plan request (name compared ignoring case and spacing). */
export function isSameRequest(
  first: CreatePlanRequest,
  second: CreatePlanRequest,
): boolean {
  return (
    toComparableName(first.name) === toComparableName(second.name) &&
    first.price === second.price &&
    (first.durationDays ?? 0) === (second.durationDays ?? 0) &&
    (first.durationMonths ?? 0) === (second.durationMonths ?? 0)
  );
}
