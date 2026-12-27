import z from "zod";

/** Shown by the error state when the payments list response is malformed. */
export const INCOMPLETE_PAYMENTS_LIST_RESPONSE_MESSAGE =
  "El servidor envió datos incompletos de los pagos. Inténtalo de nuevo y, si se repite, avisa al soporte.";

const isoDateTimeSchema = z.iso.datetime({ offset: true });

/** Payment returned by `GET /payments` (backend `PaymentListItemOutput`, COP integers). */
const paymentListItemResponseSchema = z.object({
  id: z.string().min(1),
  saleId: z.string().min(1),
  /** Consecutive number of its sale. */
  saleNumber: z.number().int().positive(),
  /** Register that was open when the money came in. */
  cashRegisterId: z.string().min(1),
  userId: z.string().min(1),
  amount: z.number().int(),
  method: z.enum(["CASH", "CARD", "TRANSFER"]),
  createdAt: isoDateTimeSchema.nullable(),
});

export type PaymentListItemOutput = z.infer<typeof paymentListItemResponseSchema>;

const paymentsListResponseSchema = z.array(paymentListItemResponseSchema);

export function parsePaymentsListResponse(
  payload: unknown,
): PaymentListItemOutput[] {
  const parsed = paymentsListResponseSchema.safeParse(payload);

  if (!parsed.success) {
    throw new Error(INCOMPLETE_PAYMENTS_LIST_RESPONSE_MESSAGE, {
      cause: parsed.error,
    });
  }

  return parsed.data;
}
