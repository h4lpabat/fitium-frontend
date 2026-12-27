import z from "zod";

import type { Customer } from "@/features/customers/types/customer";
import type { CustomerHistory } from "@/features/customers/types/customer-history";

/** Shown by the error state when the server breaks the agreed contract. */
export const INCOMPLETE_CUSTOMER_RESPONSE_MESSAGE =
  "El servidor envió datos de clientes incompletos. Inténtalo de nuevo y, si se repite, avisa al soporte.";

const UNNAMED_PLAN_LABEL = "Plan sin nombre";

/** ISO 8601 date-time, as the backend serializes its `Date` fields. */
const isoDateTimeSchema = z.iso.datetime({ offset: true });

/** Customer exactly as every customer endpoint returns it. */
const customerResponseSchema = z.object({
  id: z.string().min(1),
  firstName: z.string(),
  lastName: z.string(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  status: z.boolean(),
});

const customerListResponseSchema = z.array(customerResponseSchema);

const membershipResponseSchema = z.object({
  id: z.string().min(1),
  planName: z.string().nullable(),
  startDate: isoDateTimeSchema,
  endDate: isoDateTimeSchema,
  status: z.enum(["ACTIVE", "EXPIRED", "CANCELLED"]),
});

const saleResponseSchema = z.object({
  id: z.string().min(1),
  saleNumber: z.number().int().positive(),
  createdAt: isoDateTimeSchema,
  paymentType: z.enum(["CASH", "INSTALLMENTS"]),
  total: z.number(),
  pendingBalance: z.number(),
  status: z.enum(["PAID", "PENDING", "CANCELLED"]),
});

/** `GET /customers/:id/history` (`GetCustomerHistoryOutput` in the backend). */
const customerHistoryResponseSchema = z.object({
  customer: customerResponseSchema,
  pendingBalance: z.number(),
  currentMembership: membershipResponseSchema.nullable(),
  sales: z.array(saleResponseSchema),
});

/**
 * Validates a response against its schema. A contract break is a technical
 * error: it must reach the error state instead of inventing values.
 */
function parseResponse<TOutput>(
  schema: z.ZodType<TOutput>,
  payload: unknown,
): TOutput {
  const parsed = schema.safeParse(payload);

  if (!parsed.success) {
    throw new Error(INCOMPLETE_CUSTOMER_RESPONSE_MESSAGE, {
      cause: parsed.error,
    });
  }

  return parsed.data;
}

export function parseCustomerResponse(payload: unknown): Customer {
  return parseResponse(customerResponseSchema, payload);
}

export function parseCustomerListResponse(payload: unknown): Customer[] {
  return parseResponse(customerListResponseSchema, payload);
}

export function parseCustomerHistoryResponse(
  payload: unknown,
): CustomerHistory {
  const history = parseResponse(customerHistoryResponseSchema, payload);
  const currentMembership = history.currentMembership
    ? {
        ...history.currentMembership,
        planName: history.currentMembership.planName ?? UNNAMED_PLAN_LABEL,
      }
    : null;
  const sales = [...history.sales].sort(
    (first, second) => Date.parse(second.createdAt) - Date.parse(first.createdAt),
  );

  return { ...history, currentMembership, sales };
}
