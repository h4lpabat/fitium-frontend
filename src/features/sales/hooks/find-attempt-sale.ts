import { addCalendarDays } from "@/shared/utils/calendar-day";

import type { StoredCreateSaleRequest } from "../api/create-sale.api";
import type { SaleDetailOutput } from "../api/sale-response";
import { getAllSales, getSaleById, type SaleListRangeFilters } from "../api/sale.api";
import type { SaleCreateLine } from "../types/sale-cart";
import type { SaleAttempt } from "./sale-attempt-store";

/**
 * Filters of `GET /sales` that must contain the attempt: same register,
 * payment type and customer, from the day it was sent to the next one (a
 * sale sent just before midnight may commit after it).
 */
export function getSaleAttemptListFilters(
  request: StoredCreateSaleRequest,
  calendarDay: string,
): SaleListRangeFilters {
  const { cashRegisterId, customerId } = request.body;

  return {
    cashRegisterId,
    paymentType: request.paymentType,
    ...(customerId ? { customerId } : {}),
    startDate: calendarDay,
    endDate: addCalendarDays(calendarDay, 1) ?? calendarDay,
  };
}

/** Ids of the sales matching the attempt's filters right before sending. */
export async function readKnownSaleIds(
  request: StoredCreateSaleRequest,
  calendarDay: string,
): Promise<string[]> {
  const sales = await getAllSales(getSaleAttemptListFilters(request, calendarDay));

  return sales.map((sale) => sale.id);
}

function toLineKeys(lines: readonly SaleCreateLine[]): string {
  return lines
    .map((line) =>
      "productId" in line
        ? `product:${line.productId.toLowerCase()}:${line.quantity}`
        : `plan:${line.planId.toLowerCase()}:1`,
    )
    .sort()
    .join("|");
}

function hasSameLines(sale: SaleDetailOutput, request: StoredCreateSaleRequest): boolean {
  const saleLines = sale.items.flatMap<SaleCreateLine>((saleLine) => {
    if (saleLine.productId) {
      return [{ productId: saleLine.productId, quantity: saleLine.quantity }];
    }
    return saleLine.planId ? [{ planId: saleLine.planId, quantity: 1 }] : [];
  });

  return toLineKeys(saleLines) === toLineKeys(request.body.items);
}

function hasSamePayment(sale: SaleDetailOutput, request: StoredCreateSaleRequest): boolean {
  if (request.paymentType === "CASH") {
    return sale.payments.some(
      (payment) => payment.method === request.body.paymentMethod,
    );
  }

  const initialPayment = request.body.initialPayment;

  return (
    initialPayment === undefined ||
    sale.payments.some(
      (payment) =>
        payment.amount === initialPayment.amount &&
        payment.method === initialPayment.method,
    )
  );
}

/**
 * The sale created by the attempt, if it exists: a sale that was not there
 * before sending, made by the same user for the same customer, with the same
 * lines and payment. Returns its id or `null`.
 */
export async function findAttemptSaleId(attempt: SaleAttempt): Promise<string | null> {
  const { request } = attempt;
  const sales = await getAllSales(
    getSaleAttemptListFilters(request, attempt.calendarDay),
  );
  const expectedCustomerId = request.body.customerId?.toLowerCase() ?? null;
  const candidates = sales.filter(
    (sale) =>
      !attempt.knownSaleIds.includes(sale.id) &&
      (attempt.userId === null || sale.userId === attempt.userId) &&
      (sale.customerId?.toLowerCase() ?? null) === expectedCustomerId,
  );

  for (const candidate of candidates) {
    const sale = await getSaleById(candidate.id);

    if (hasSameLines(sale, request) && hasSamePayment(sale, request)) {
      return sale.id;
    }
  }

  return null;
}
