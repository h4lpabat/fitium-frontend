export type MembershipPlan = {
  id: string;
  name: string;
  price: number;
  status: boolean;
  durationDays: number;
  durationMonths: number;
};

/** Campos editables de un plan. */
export type PlanEditInput = {
  name: string;
  price: number;
};

/**
 * Body of `POST /membership-plans`: exactly one duration (days XOR months),
 * price as whole COP.
 */
export type CreatePlanRequest = {
  name: string;
  price: number;
} & (
  | { durationDays: number; durationMonths?: never }
  | { durationMonths: number; durationDays?: never }
);
