import z from "zod";

import type { Membership } from "../types/membership";

/** Shown by the error state when the memberships response is malformed. */
export const INCOMPLETE_MEMBERSHIPS_RESPONSE_MESSAGE =
  "El servidor envió datos incompletos de las membresías. Inténtalo de nuevo y, si se repite, avisa al soporte.";

const calendarDaySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const isoDateTimeSchema = z.iso.datetime({ offset: true });

const membershipResponseSchema = z.object({
  id: z.string().min(1),
  customerId: z.string().min(1),
  planId: z.string().min(1),
  saleId: z.string().min(1),
  startDate: calendarDaySchema,
  endDate: calendarDaySchema,
  status: z.enum(["ACTIVE", "EXPIRED", "CANCELLED"]),
  isCurrent: z.boolean(),
  createdAt: isoDateTimeSchema.nullable(),
});

const membershipsPageResponseSchema = z.object({
  items: z.array(membershipResponseSchema),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  total: z.number().int().nonnegative(),
});

export type MembershipsPage = {
  items: Membership[];
  page: number;
  pageSize: number;
  total: number;
};

export function parseMembershipsPageResponse(
  payload: unknown,
): MembershipsPage {
  const parsed = membershipsPageResponseSchema.safeParse(payload);

  if (!parsed.success) {
    throw new Error(INCOMPLETE_MEMBERSHIPS_RESPONSE_MESSAGE, {
      cause: parsed.error,
    });
  }

  return parsed.data;
}
