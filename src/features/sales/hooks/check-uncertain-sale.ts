import type { QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { addCalendarDays } from "@/shared/utils/calendar-day";

import type { CreateSaleRequest } from "../api/create-sale.api";
import type { SaleDetailOutput } from "../api/sale-response";
import { getAllSales, getSaleById, type SaleListRangeFilters } from "../api/sale.api";
import { resetSaleDraftIfSent } from "../store/sale-draft-store";
import type { SaleCreateLine } from "../types/sale-cart";
import {
  getSaleAttemptStore,
  type SaleAttempt,
  type SaleAttemptRecord,
} from "./sale-attempt-store";
import { SALE_AFFECTED_KEYS } from "./sale-affected-keys";

/**
 * How long after sending a missing sale can still show up: the backend
 * transaction waits up to 5 s for a connection and runs up to 10 s
 * (`unit-of-work.ts`), and the request may arrive late. Only after this the
 * answer «it is not there» is final.
 */
export const UNCERTAIN_SALE_SETTLE_MILLISECONDS = 20_000;

function waitMilliseconds(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

/**
 * Filters of `GET /sales` that must contain the attempt: same register,
 * payment type and customer, from the day it was sent to the next one (a
 * sale sent just before midnight may commit after it).
 */
export function getSaleAttemptListFilters(
  request: CreateSaleRequest,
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
  request: CreateSaleRequest,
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

function hasSameLines(sale: SaleDetailOutput, request: CreateSaleRequest): boolean {
  const saleLines = sale.items.flatMap<SaleCreateLine>((saleLine) => {
    if (saleLine.productId) {
      return [{ productId: saleLine.productId, quantity: saleLine.quantity }];
    }
    return saleLine.planId ? [{ planId: saleLine.planId, quantity: 1 }] : [];
  });

  return toLineKeys(saleLines) === toLineKeys(request.body.items);
}

function hasSamePayment(sale: SaleDetailOutput, request: CreateSaleRequest): boolean {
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
async function findAttemptSaleId(attempt: SaleAttempt): Promise<string | null> {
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

/**
 * Reads the day's sales after an uncertain sale and records the outcome in
 * the attempt store. It does not depend on any screen being open: the charge
 * and new sale screens show its result whenever they are opened.
 */
export async function checkUncertainSale(
  queryClient: QueryClient,
  attempt: SaleAttempt,
): Promise<void> {
  const store = getSaleAttemptStore();
  store.setRecord({ status: "checking", attempt });

  /**
   * Writes the outcome only if the stored attempt is still this one: after a
   * logout and another user's login, or a newer sale, it is not ours.
   */
  function isStillCurrentAttempt(): boolean {
    return store.getRecord()?.attempt.idempotencyKey === attempt.idempotencyKey;
  }

  function settle(record: SaleAttemptRecord): boolean {
    if (!isStillCurrentAttempt()) {
      return false;
    }
    store.setRecord(record);
    return true;
  }

  try {
    let saleId = await findAttemptSaleId(attempt);
    const remainingSettleMilliseconds =
      attempt.sentAtMilliseconds + UNCERTAIN_SALE_SETTLE_MILLISECONDS - Date.now();

    // After a 2xx it is already saved: no need to wait for it to show up.
    if (
      saleId === null &&
      !attempt.isAcknowledged &&
      remainingSettleMilliseconds > 0 &&
      isStillCurrentAttempt()
    ) {
      // Too early to say it is missing: read once more when it no longer can
      // show up (stays «checking», so selling again stays locked).
      await waitMilliseconds(remainingSettleMilliseconds);
      saleId = await findAttemptSaleId(attempt);
    }

    if (saleId === null) {
      settle({
        status: attempt.isAcknowledged ? "registered-unconfirmed" : "not-registered",
        attempt,
      });
      return;
    }

    if (!settle({ status: "registered", attempt, saleId })) {
      return;
    }
    resetSaleDraftIfSent(attempt.draftId);
    for (const queryKey of SALE_AFFECTED_KEYS) {
      void queryClient.invalidateQueries({ queryKey });
    }
    toast.success("Venta registrada", {
      description: "El servidor sí guardó la venta. No la vuelvas a registrar.",
    });
  } catch {
    settle({ status: "check-failed", attempt });
  }
}
