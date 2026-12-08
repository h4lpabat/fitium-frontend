import z from "zod";

/** Shown by the error state when the sales list response is malformed. */
export const INCOMPLETE_SALES_LIST_RESPONSE_MESSAGE =
  "El servidor envió datos incompletos del listado de ventas. Inténtalo de nuevo y, si se repite, avisa al soporte.";

const isoDateTimeSchema = z.iso.datetime({ offset: true });

/** Sale header returned by `GET /sales` (backend `SaleOutput`). */
const saleSummaryResponseSchema = z.object({
  id: z.string().min(1),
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

export function parseSalesListResponse(payload: unknown): SalesListOutput {
  const parsed = salesListResponseSchema.safeParse(payload);

  if (!parsed.success) {
    throw new Error(INCOMPLETE_SALES_LIST_RESPONSE_MESSAGE, {
      cause: parsed.error,
    });
  }

  return parsed.data;
}
