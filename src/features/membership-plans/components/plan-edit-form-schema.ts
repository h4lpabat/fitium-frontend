import z from "zod";

import { planNameSchema, planPriceSchema } from "../types/plan-create-form";

/** Same rules as creating: the backend PATCH reuses the create name/price schemas. */
export const planEditSchema = z.object({
  name: planNameSchema,
  price: planPriceSchema,
});

export type PlanEditFormValues = z.infer<typeof planEditSchema>;

export const EMPTY_PLAN_EDIT_VALUES: Partial<PlanEditFormValues> = {
  name: "",
  price: undefined,
};
