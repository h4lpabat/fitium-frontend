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
