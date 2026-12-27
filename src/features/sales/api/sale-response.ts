import z from "zod";

/** Shown by the error state when the sales list response is malformed. */
export const INCOMPLETE_SALES_LIST_RESPONSE_MESSAGE =
  "El servidor envió datos incompletos del listado de ventas. Inténtalo de nuevo y, si se repite, avisa al soporte.";

const isoDateTimeSchema = z.iso.datetime({ offset: true });

/** Sale header returned by `GET /sales` (backend `SaleOutput`). */
const saleSummaryResponseSchema = z.object({
  id: z.string().min(1),
  /** Consecutive number, the same on every screen (shown as V-000045). */
  saleNumber: z.number().int().positive(),
  cashRegisterId: z.string().min(1),
  userId: z.string().min(1),
  customerId: z.string().nullable(),
  paymentType: z.enum(["CASH", "INSTALLMENTS"]),
  status: z.enum(["PAID", "PENDING", "CANCELLED"]),
  total: z.number(),
  pendingBalance: z.number(),
  createdAt: isoDateTimeSchema.nullable(),
  cancelledAt: isoDateTimeSchema.nullable(),
  cancelledById: z.string().nullable(),
  cancellationReason: z.string().nullable(),
});

export type SaleSummaryOutput = z.infer<typeof saleSummaryResponseSchema>;

/** Page of sale headers (`{ items, page, pageSize, total }`). */
const salesListResponseSchema = z.object({
  items: z.array(saleSummaryResponseSchema),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  total: z.number().int().nonnegative(),
});

export type SalesListOutput = z.infer<typeof salesListResponseSchema>;

/** Shown by the error state when the sale detail response is malformed. */
export const INCOMPLETE_SALE_DETAIL_RESPONSE_MESSAGE =
  "El servidor envió datos incompletos de la venta. Inténtalo de nuevo y, si se repite, avisa al soporte.";

const calendarDaySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** Sale line (backend `SaleItemOutput`). */
const saleItemResponseSchema = z.object({
  id: z.string().min(1),
  productId: z.string().nullable(),
  planId: z.string().nullable(),
  description: z.string(),
  quantity: z.number(),
  unitPrice: z.number(),
  subtotal: z.number(),
});

export type SaleItemOutput = z.infer<typeof saleItemResponseSchema>;

/** Payment of the sale (backend `PaymentOutput`). */
const salePaymentResponseSchema = z.object({
  id: z.string().min(1),
  /** Register the money went into (the open one when it was paid). */
  cashRegisterId: z.string().min(1),
  /** User who registered it. */
  userId: z.string().min(1),
  amount: z.number(),
  method: z.enum(["CASH", "CARD", "TRANSFER"]),
  createdAt: isoDateTimeSchema.nullable(),
});

export type SalePaymentOutput = z.infer<typeof salePaymentResponseSchema>;

/** Membership created by the sale (backend `MembershipOutput`). */
const saleMembershipResponseSchema = z.object({
  id: z.string().min(1),
  planId: z.string().min(1),
  /** Calendar day `YYYY-MM-DD` (inclusive). */
  startDate: calendarDaySchema,
  /** Calendar day `YYYY-MM-DD` (exclusive: access ends the day before). */
  endDate: calendarDaySchema,
  status: z.enum(["ACTIVE", "EXPIRED", "CANCELLED"]),
});

export type SaleMembershipOutput = z.infer<typeof saleMembershipResponseSchema>;

/** Full sale (`GET /sales/:id`, backend `SaleDetailOutput`). */
const saleDetailResponseSchema = saleSummaryResponseSchema.extend({
  /** Consecutive number of the register the sale was made in. */
  cashRegisterNumber: z.number().int().positive(),
  /** Raw name of who made the sale (formatted only for display). */
  userName: z.string().min(1),
  /** Raw name of who cancelled it; `null` if it is not cancelled. */
  cancelledByName: z.string().nullable(),
  items: z.array(saleItemResponseSchema),
  payments: z.array(salePaymentResponseSchema),
  memberships: z.array(saleMembershipResponseSchema),
});

export type SaleDetailOutput = z.infer<typeof saleDetailResponseSchema>;

export function parseSaleDetailResponse(payload: unknown): SaleDetailOutput {
  const parsed = saleDetailResponseSchema.safeParse(payload);

  if (!parsed.success) {
    throw new Error(INCOMPLETE_SALE_DETAIL_RESPONSE_MESSAGE, {
      cause: parsed.error,
    });
  }

  return parsed.data;
}

export function parseSalesListResponse(payload: unknown): SalesListOutput {
  const parsed = salesListResponseSchema.safeParse(payload);

  if (!parsed.success) {
    throw new Error(INCOMPLETE_SALES_LIST_RESPONSE_MESSAGE, {
      cause: parsed.error,
    });
  }

  return parsed.data;
}
