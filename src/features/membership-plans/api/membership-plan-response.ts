import z from "zod";

import type { MembershipPlan } from "../types/membership-plan";

export const INCOMPLETE_PLAN_RESPONSE_MESSAGE =
  "El servidor respondió con datos del plan incompletos. Revisa la lista de planes antes de volver a intentarlo.";

/**
 * The server answered 2xx but the body breaks the agreed contract. The write
 * may have been saved, so callers treat it as "outcome unknown".
 */
export class PlanResponseContractError extends Error {
  constructor(cause: unknown) {
    super(INCOMPLETE_PLAN_RESPONSE_MESSAGE, { cause });
    this.name = "PlanResponseContractError";
  }
}

/** The backend sends `null` for the unused duration; the UI type uses 0. */
const durationSchema = z
  .number()
  .int()
  .nonnegative()
  .nullable()
  .transform((duration) => duration ?? 0);

/**
 * `CreateMembershipPlanOutput` of the backend. The plan has exactly one
 * positive duration (days XOR months), like the backend entity invariant.
 */
const membershipPlanResponseSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    durationDays: durationSchema,
    durationMonths: durationSchema,
    price: z.number().int().positive(),
    status: z.boolean(),
  })
  .refine((plan) => (plan.durationDays > 0) !== (plan.durationMonths > 0), {
    message: "The plan must have exactly one positive duration.",
  });

export function parseMembershipPlanResponse(payload: unknown): MembershipPlan {
  const parsed = membershipPlanResponseSchema.safeParse(payload);

  if (!parsed.success) {
    throw new PlanResponseContractError(parsed.error);
  }

  return parsed.data;
}
