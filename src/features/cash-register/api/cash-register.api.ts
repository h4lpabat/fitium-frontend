import axios from "axios";

import {
  getAllSalesWithConsistency,
  getPayments,
  type PaymentListItemOutput,
} from "@/features/sales";
import { getApiErrorMessage, http, type ApiResponse } from "@/shared/api/http";
import {
  parseCashRegisterSummaryResponse,
  type CashRegisterSummary,
} from "@/features/cash-register/api/cash-register-summary-response";
import type {
  CashRegister,
  CashRegisterCloseDetail,
  CashRegisterDetail,
  CashRegisterHistoryItem,
  CashRegisterShift,
} from "@/features/cash-register/types/cash-register.type";
import {
  buildCashRegisterMovements,
  reconcileCashRegisterMovements,
} from "@/features/cash-register/utils/cash-register-movements";
import { addCalendarDays, getBusinessCalendarDay } from "@/shared/utils/calendar-day";
import { parseApiDate } from "@/shared/utils/date";

export async function getCashRegisters(): Promise<CashRegisterHistoryItem[]> {
  const response =
    await http.get<ApiResponse<CashRegisterHistoryItem[]>>("/cash-registers");

  return response.data.data;
}

export async function getOpenCashRegister(): Promise<CashRegister | null> {
  const response = await http.get<ApiResponse<CashRegister | null>>(
    "/cash-registers/open",
  );

  return response.data.data;
}

export async function getByIdCashRegister(
  cashId: string,
): Promise<CashRegisterDetail | null> {
  const response = await http.get<ApiResponse<CashRegisterDetail | null>>(
    `/cash-registers/${cashId}`,
  );

  return response.data.data;
}

/** Up-to-date totals of a shift, open or closed, validated. */
export async function getCashRegisterSummary(
  cashRegisterId: string,
  signal?: AbortSignal,
): Promise<CashRegisterSummary> {
  const response = await http.get<ApiResponse<unknown>>(
    `/cash-registers/${encodeURIComponent(cashRegisterId)}/summary`,
    { signal },
  );

  return parseCashRegisterSummaryResponse(response.data.data);
}

/**
 * Register to close with its up-to-date cash totals, or `null` if it does not
 * exist. The plain detail only has `expectedAmount` after closing, so the
 * close page reads the summary instead.
 */
export async function getCashRegisterCloseDetail(
  cashRegisterId: string,
): Promise<CashRegisterCloseDetail | null> {
  let summary: CashRegisterSummary;
  try {
    summary = await getCashRegisterSummary(cashRegisterId);
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) {
      return null;
    }
    throw error;
  }

  return {
    id: summary.id,
    status: summary.status,
    openedAt: summary.openedAt,
    closedAt: summary.closedAt,
    initialAmount: summary.initialAmount,
    cashMovement: summary.paymentsByMethod.CASH,
    expectedAmount:
      summary.status === "OPEN" ? summary.expectedCashNow : summary.expectedAmount,
    countedAmount: summary.countedAmount,
  };
}

function getLatestCalendarDay(calendarDays: string[]): string {
  return calendarDays.reduce((latest, calendarDay) =>
    calendarDay > latest ? calendarDay : latest,
  );
}

/**
 * Bogota calendar days covering the sales of a shift: from its opening day
 * to its closing day. An open shift ends the day after the latest of «today
 * on this device» and «day of the newest payment», so a device clock that is
 * behind (even by days) does not hide the newest sales. Never before the
 * opening day.
 */
function getShiftSalesDateRange(
  summary: CashRegisterSummary,
  payments: PaymentListItemOutput[],
  now: Date,
) {
  const startDate = getBusinessCalendarDay(new Date(summary.openedAt));

  if (summary.closedAt) {
    const closingDay = getBusinessCalendarDay(new Date(summary.closedAt));

    return { startDate, endDate: getLatestCalendarDay([startDate, closingDay]) };
  }

  const paymentDays = payments.flatMap((payment) => {
    const paidAt = parseApiDate(payment.createdAt);

    return paidAt ? [getBusinessCalendarDay(paidAt)] : [];
  });
  const latestKnownDay = getLatestCalendarDay([
    getBusinessCalendarDay(now),
    ...paymentDays,
  ]);
  const dayAfterLatest = addCalendarDays(latestKnownDay, 1) ?? latestKnownDay;

  return {
    startDate,
    endDate: getLatestCalendarDay([startDate, dayAfterLatest]),
  };
}

/**
 * Runs the shift's requests on a signal of their own, linked to the query's:
 * the query's cancellation reaches every request, and the first failure
 * cancels the requests still running (no wasted pages).
 */
async function runWithLinkedAbort<TResult>(
  signal: AbortSignal | undefined,
  run: (linkedSignal: AbortSignal) => Promise<TResult>,
): Promise<TResult> {
  const controller = new AbortController();
  const forwardAbort = () => controller.abort(signal?.reason);

  if (signal?.aborted) {
    forwardAbort();
  } else {
    signal?.addEventListener("abort", forwardAbort, { once: true });
  }

  try {
    return await run(controller.signal);
  } catch (error) {
    controller.abort();
    throw error;
  } finally {
    signal?.removeEventListener("abort", forwardAbort);
  }
}

/**
 * Summary and movements of a shift. There is no movements endpoint: they are
 * built from the shift's sales (`GET /sales?cashRegisterId=`, every page) and
 * the register's payments (`GET /payments?cashRegisterId=`). The figures to
 * show are always the summary's; the movements are checked against it.
 */
export async function getCashRegisterShift(
  cashRegisterId: string,
  signal?: AbortSignal,
  now: Date = new Date(),
): Promise<CashRegisterShift> {
  return runWithLinkedAbort(signal, async (linkedSignal) => {
    const [summary, payments] = await Promise.all([
      getCashRegisterSummary(cashRegisterId, linkedSignal),
      getPayments({ cashRegisterId }, linkedSignal),
    ]);
    const salesWalk = await getAllSalesWithConsistency(
      { cashRegisterId, ...getShiftSalesDateRange(summary, payments, now) },
      linkedSignal,
    );

    const movements = buildCashRegisterMovements(salesWalk.sales, payments);
    const areSalesComplete = salesWalk.isConsistent;

    // The summary was read before the lists: a sale or payment made in
    // between would raise a false «no cuadran». Re-read it once, silently;
    // the notice shows only if the newer summary still differs.
    if (reconcileCashRegisterMovements(movements, summary).isConsistent) {
      return { summary, movements, areSalesComplete };
    }

    return {
      summary: await getCashRegisterSummary(cashRegisterId, linkedSignal),
      movements,
      areSalesComplete,
    };
  });
}

export async function openCashRegister(
  initialAmount: number,
): Promise<CashRegister> {
  const response = await http.post<ApiResponse<CashRegister>>(
    "/cash-registers",
    { initialAmount },
  );

  return response.data.data;
}

export async function closeCashRegister(
  cashRegisterId: string,
  countedAmount: number,
): Promise<CashRegister> {
  const response = await http.patch<ApiResponse<CashRegister>>(
    `/cash-registers/close/${cashRegisterId}`,
    {
      countedAmount,
    },
  );

  return response.data.data;
}

export function getCashRegisterErrorMessage(
  error: unknown,
  fallback = "No se pudo completar la operación. Inténtalo de nuevo.",
): string {
  return getApiErrorMessage(error, fallback);
}
