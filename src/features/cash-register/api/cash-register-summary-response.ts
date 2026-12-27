import z from "zod";

/** Shown by the error state when the register summary response is malformed. */
export const INCOMPLETE_CASH_REGISTER_SUMMARY_RESPONSE_MESSAGE =
  "El servidor envió datos incompletos del resumen de la caja. Inténtalo de nuevo y, si se repite, avisa al soporte.";

const isoDateTimeSchema = z.iso.datetime({ offset: true });
const copAmountSchema = z.number().int();
const countSchema = z.number().int().nonnegative();

/**
 * Register summary (`GET /cash-registers/:id/summary`, backend
 * `CashRegisterSummaryOutput`). Every amount is an integer COP value. The
 * backend leaves payments of CANCELLED sales out of `paymentsByMethod` and
 * `expectedCashNow`.
 */
const cashRegisterSummaryResponseSchema = z.object({
  id: z.string().min(1),
  /** Consecutive number, the same on every screen (shown as C-0012). */
  registerNumber: z.number().int().positive(),
  status: z.enum(["OPEN", "CLOSED"]),
  openedAt: isoDateTimeSchema,
  closedAt: isoDateTimeSchema.nullable(),
  initialAmount: copAmountSchema,
  paymentsByMethod: z.object({
    CASH: copAmountSchema,
    CARD: copAmountSchema,
    TRANSFER: copAmountSchema,
  }),
  /** Initial amount + cash payments of sales that are not cancelled. */
  expectedCashNow: copAmountSchema,
  expectedAmount: copAmountSchema.nullable(),
  countedAmount: copAmountSchema.nullable(),
  difference: copAmountSchema.nullable(),
  /** Sales of this register that are not cancelled. */
  salesCount: countSchema,
  cancelledSalesCount: countSchema,
  pendingBalanceTotal: copAmountSchema,
});

export type CashRegisterSummary = z.infer<
  typeof cashRegisterSummaryResponseSchema
>;

export function parseCashRegisterSummaryResponse(
  payload: unknown,
): CashRegisterSummary {
  const parsed = cashRegisterSummaryResponseSchema.safeParse(payload);

  if (!parsed.success) {
    throw new Error(INCOMPLETE_CASH_REGISTER_SUMMARY_RESPONSE_MESSAGE, {
      cause: parsed.error,
    });
  }

  return parsed.data;
}
