import z from "zod";

import type {
  DashboardSummary,
  MembershipsOverview,
  NewCustomersSeries,
  PaymentsByMethod,
  RevenueSeries,
  SalesByCategory,
  StockOverview,
  TopProducts,
} from "../types/dashboard";

/** Shown by the error states when the server breaks the agreed contract. */
export const INCOMPLETE_DASHBOARD_RESPONSE_MESSAGE =
  "El servidor envió datos del dashboard incompletos. Inténtalo de nuevo y, si se repite, avisa al soporte.";

/** Bogota calendar day (`YYYY-MM-DD`). */
const calendarDaySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
/** Integer COP (the backend sums with `::bigint`). */
const moneySchema = z.number().int();
const countSchema = z.number().int().nonnegative();
const changePercentageSchema = z.number().nullable();

const periodSchema = z.object({ startDate: calendarDaySchema, endDate: calendarDaySchema });
const granularitySchema = z.enum(["day", "week", "month"]);

const summaryResponseSchema = z.object({
  period: periodSchema,
  previousPeriod: periodSchema,
  revenue: z.object({
    paymentsReceived: moneySchema,
    salesTotal: moneySchema,
    pendingBalance: moneySchema,
    previousPaymentsReceived: moneySchema,
    previousSalesTotal: moneySchema,
    paymentsReceivedChangePct: changePercentageSchema,
    salesTotalChangePct: changePercentageSchema,
  }),
  sales: z.object({
    count: countSchema,
    paidCount: countSchema,
    pendingCount: countSchema,
    cancelledCount: countSchema,
    averageTicket: moneySchema,
    previousCount: countSchema,
    countChangePct: changePercentageSchema,
  }),
  customers: z.object({
    newCount: countSchema,
    previousNewCount: countSchema,
    newCountChangePct: changePercentageSchema,
  }),
  accountsReceivable: moneySchema,
  memberships: z.object({ activeCount: countSchema, expiringSoonCount: countSchema }),
  stock: z.object({
    totalProducts: countSchema,
    activeProducts: countSchema,
    outOfStockCount: countSchema,
    lowStockCount: countSchema,
    inventoryValue: moneySchema,
    lowStockThreshold: countSchema,
  }),
});

const revenueSeriesResponseSchema = z.object({
  period: periodSchema,
  granularity: granularitySchema,
  points: z.array(
    z.object({
      date: calendarDaySchema,
      payments: moneySchema,
      salesTotal: moneySchema,
      salesCount: countSchema,
    }),
  ),
  totals: z.object({ payments: moneySchema, salesTotal: moneySchema, salesCount: countSchema }),
});

const paymentsByMethodResponseSchema = z.object({
  period: periodSchema,
  total: moneySchema,
  count: countSchema,
  methods: z.array(
    z.object({
      method: z.enum(["CASH", "CARD", "TRANSFER"]),
      amount: moneySchema,
      count: countSchema,
      percentage: z.number(),
    }),
  ),
});

const rankingItemFields = { name: z.string(), quantity: countSchema, revenue: moneySchema };

const topProductsResponseSchema = z.object({
  period: periodSchema,
  limit: countSchema,
  items: z.array(z.object({ productId: z.string().min(1), ...rankingItemFields })),
});

const salesByCategoryResponseSchema = z.object({
  period: periodSchema,
  items: z.array(z.object({ categoryId: z.string().min(1), ...rankingItemFields })),
});

const newCustomersSeriesResponseSchema = z.object({
  period: periodSchema,
  granularity: granularitySchema,
  total: countSchema,
  points: z.array(z.object({ date: calendarDaySchema, count: countSchema })),
});

const stockOverviewResponseSchema = z.object({
  threshold: countSchema,
  totalProducts: countSchema,
  activeProducts: countSchema,
  outOfStockCount: countSchema,
  lowStockCount: countSchema,
  inventoryValue: moneySchema,
  lowStock: z.array(
    z.object({
      id: z.string().min(1),
      name: z.string(),
      stock: z.number().int(),
      price: moneySchema,
      categoryName: z.string(),
    }),
  ),
});

const membershipsOverviewResponseSchema = z.object({
  period: periodSchema,
  activeCount: countSchema,
  expiringSoonCount: countSchema,
  expiringSoonDays: countSchema,
  newCount: countSchema,
  cancelledCount: countSchema,
  revenueByPlan: z.array(
    z.object({
      planId: z.string().min(1),
      name: z.string(),
      count: countSchema,
      revenue: moneySchema,
    }),
  ),
});

/**
 * Validates a response against its schema. A contract break is a technical
 * error: it must reach the error state instead of inventing values.
 */
function parseResponse<TOutput>(schema: z.ZodType<TOutput>, payload: unknown): TOutput {
  const parsed = schema.safeParse(payload);

  if (!parsed.success) {
    throw new Error(INCOMPLETE_DASHBOARD_RESPONSE_MESSAGE, { cause: parsed.error });
  }

  return parsed.data;
}

export const parseDashboardSummaryResponse = (payload: unknown): DashboardSummary =>
  parseResponse(summaryResponseSchema, payload);

export const parseRevenueSeriesResponse = (payload: unknown): RevenueSeries =>
  parseResponse(revenueSeriesResponseSchema, payload);

export const parsePaymentsByMethodResponse = (payload: unknown): PaymentsByMethod =>
  parseResponse(paymentsByMethodResponseSchema, payload);

export const parseTopProductsResponse = (payload: unknown): TopProducts =>
  parseResponse(topProductsResponseSchema, payload);

export const parseSalesByCategoryResponse = (payload: unknown): SalesByCategory =>
  parseResponse(salesByCategoryResponseSchema, payload);

export const parseNewCustomersSeriesResponse = (payload: unknown): NewCustomersSeries =>
  parseResponse(newCustomersSeriesResponseSchema, payload);

export const parseStockOverviewResponse = (payload: unknown): StockOverview =>
  parseResponse(stockOverviewResponseSchema, payload);

export const parseMembershipsOverviewResponse = (payload: unknown): MembershipsOverview =>
  parseResponse(membershipsOverviewResponseSchema, payload);
