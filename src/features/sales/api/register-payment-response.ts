import z from "zod";

/** Shown when the server answers a registered payment with malformed data. */
export const INCOMPLETE_REGISTER_PAYMENT_RESPONSE_MESSAGE =
  "El servidor envió datos incompletos del abono. Revisa los pagos de la venta antes de volver a registrarlo.";

/** Payment methods accepted by the backend (`PaymentMethodEnum`). */
export const PAYMENT_METHODS = ["CASH", "CARD", "TRANSFER"] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

const isoDateTimeSchema = z.iso.datetime({ offset: true });

/** Payment created by `POST /payments` (backend `PaymentOutput`). */
const registeredPaymentResponseSchema = z.object({
  id: z.string().min(1),
  saleId: z.string().min(1),
  cashRegisterId: z.string().min(1),
  userId: z.string().min(1),
  amount: z.number(),
  method: z.enum(PAYMENT_METHODS),
  createdAt: isoDateTimeSchema.nullable(),
});

/**
 * Answer of `POST /payments` (backend `RegisterInstallmentPaymentOutput`).
 * `sale` is only a partial header: never store it as a full sale.
 */
const registerPaymentResponseSchema = z.object({
  payment: registeredPaymentResponseSchema,
  sale: z.object({
    id: z.string().min(1),
    total: z.number(),
    pendingBalance: z.number(),
    status: z.enum(["PAID", "PENDING", "CANCELLED"]),
  }),
});

export type RegisterPaymentOutput = z.infer<typeof registerPaymentResponseSchema>;

export function parseRegisterPaymentResponse(
  payload: unknown,
): RegisterPaymentOutput {
  const parsed = registerPaymentResponseSchema.safeParse(payload);

  if (!parsed.success) {
    throw new Error(INCOMPLETE_REGISTER_PAYMENT_RESPONSE_MESSAGE, {
      cause: parsed.error,
    });
  }

  return parsed.data;
}
