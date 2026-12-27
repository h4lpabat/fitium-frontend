import z from "zod";

import { PAYMENT_METHODS } from "./register-payment-response";

/** Shown when the server registered the sale but its answer is malformed. */
export const INVALID_CREATED_SALE_RESPONSE_MESSAGE =
  "La venta se registró, pero el servidor envió datos incompletos. Revísala en la lista de ventas: no la vuelvas a registrar.";

const calendarDaySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** Line of the created sale (backend `CreateSaleItemOutput`). */
const createdSaleLineSchema = z.object({
  productId: z.string().nullable(),
  planId: z.string().nullable(),
  description: z.string(),
  quantity: z.number(),
  unitPrice: z.number(),
  subtotal: z.number(),
});

/** Membership created by a plan line (backend `MembershipOutput`). */
const createdSaleMembershipSchema = z.object({
  id: z.string().min(1),
  planId: z.string().min(1),
  /** Calendar day `YYYY-MM-DD` (inclusive). */
  startDate: calendarDaySchema,
  /** Calendar day `YYYY-MM-DD` (exclusive: access ends the day before). */
  endDate: calendarDaySchema,
  status: z.enum(["ACTIVE", "EXPIRED", "CANCELLED"]),
});

/**
 * Answer of `POST /sales/cash` and `POST /sales/installments` (backend
 * `CreateSaleOutput`): unlike `GET /sales/:id` it has no `userId` and its
 * payments have no id.
 */
export const createdSaleResponseSchema = z.object({
  id: z.string().min(1),
  /** Consecutive number, the same on every screen (shown as V-000045). */
  saleNumber: z.number().int().positive(),
  cashRegisterId: z.string().min(1),
  customerId: z.string().nullable(),
  paymentType: z.enum(["CASH", "INSTALLMENTS"]),
  status: z.enum(["PAID", "PENDING", "CANCELLED"]),
  total: z.number(),
  pendingBalance: z.number(),
  items: z.array(createdSaleLineSchema),
  payments: z.array(
    z.object({ amount: z.number(), method: z.enum(PAYMENT_METHODS) }),
  ),
  memberships: z.array(createdSaleMembershipSchema),
  createdAt: z.iso.datetime({ offset: true }).nullable(),
});

export type CreatedSaleOutput = z.infer<typeof createdSaleResponseSchema>;

/**
 * The request succeeded (2xx), so the sale EXISTS, but its answer could not
 * be read. Never offer to send it again: `saleId` is the id when it could be
 * read, otherwise `null` (the sale must be looked up).
 */
export class InvalidCreatedSaleResponseError extends Error {
  readonly saleId: string | null;

  constructor(saleId: string | null, cause: unknown) {
    super(INVALID_CREATED_SALE_RESPONSE_MESSAGE, { cause });
    this.name = "InvalidCreatedSaleResponseError";
    this.saleId = saleId;
  }
}

export function isInvalidCreatedSaleResponseError(
  error: unknown,
): error is InvalidCreatedSaleResponseError {
  return error instanceof InvalidCreatedSaleResponseError;
}

const saleIdOnlySchema = z.object({ id: z.string().min(1) });

export function parseCreatedSaleResponse(payload: unknown): CreatedSaleOutput {
  const parsed = createdSaleResponseSchema.safeParse(payload);

  if (!parsed.success) {
    const readableId = saleIdOnlySchema.safeParse(payload);

    throw new InvalidCreatedSaleResponseError(
      readableId.success ? readableId.data.id : null,
      parsed.error,
    );
  }

  return parsed.data;
}
