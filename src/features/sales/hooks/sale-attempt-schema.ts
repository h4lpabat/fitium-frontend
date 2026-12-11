import z from "zod";

import { PAYMENT_METHODS } from "../api/register-payment-response";

const saleCreateLineSchema = z.union([
  z.object({ productId: z.string().min(1), quantity: z.number().int().positive() }),
  z.object({ planId: z.string().min(1), quantity: z.literal(1) }),
]);

const paymentMethodSchema = z.enum(PAYMENT_METHODS);

const createSaleRequestSchema = z.discriminatedUnion("paymentType", [
  z.object({
    paymentType: z.literal("CASH"),
    body: z.object({
      cashRegisterId: z.string().min(1),
      customerId: z.string().min(1).optional(),
      items: z.array(saleCreateLineSchema),
      paymentMethod: paymentMethodSchema,
    }),
  }),
  z.object({
    paymentType: z.literal("INSTALLMENTS"),
    body: z.object({
      cashRegisterId: z.string().min(1),
      customerId: z.string().min(1),
      items: z.array(saleCreateLineSchema),
      initialPayment: z
        .object({ amount: z.number(), method: paymentMethodSchema })
        .optional(),
    }),
  }),
]);

const saleAttemptSchema = z.object({
  idempotencyKey: z.string().min(1),
  request: createSaleRequestSchema,
  knownSaleIds: z.array(z.string()),
  userId: z.string().nullable(),
  sentAtMilliseconds: z.number(),
  calendarDay: z.string(),
  draftId: z.string().nullable().optional(),
  isAcknowledged: z.boolean().optional(),
  failedAtMilliseconds: z.number().optional(),
});

/** Shape of the attempt kept in `sessionStorage` (checked when read back). */
export const saleAttemptRecordSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.enum([
      "sending",
      "checking",
      "check-failed",
      "not-registered",
      "registered-unconfirmed",
    ]),
    attempt: saleAttemptSchema,
  }),
  z.object({
    status: z.literal("registered"),
    attempt: saleAttemptSchema,
    saleId: z.string().min(1),
  }),
]);
