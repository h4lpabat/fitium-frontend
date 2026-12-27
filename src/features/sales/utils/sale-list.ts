import type { AuthUser } from "@/features/auth";
import {
  getCustomerDisplayName,
  getCustomerFullName,
  type Customer,
} from "@/features/customers";
import { parseApiDate } from "@/shared/utils/date";
import { formatPersonName } from "@/shared/utils/display-text";

import type { SaleSummaryOutput } from "../api/sale-response";
import type { SalePaymentType } from "../types/sale";

export type SaleListRow = SaleSummaryOutput & {
  createdAtDate: Date | null;
  /** Raw stored name, for sorting and filtering. */
  customerName: string;
  /** Name shown in the customer cell. */
  customerDisplayName: string;
};

/** State of the customers query used to resolve the names. */
export type CustomerNamesStatus = "loading" | "ready" | "error";

type CustomerNamesQueryState = {
  hasData: boolean;
  isPending: boolean;
  isError: boolean;
  fetchStatus: "fetching" | "paused" | "idle";
};

/**
 * Names are «ready» whenever they are known, even if a later refresh failed
 * (the notice would contradict the names on screen). Without names, only a
 * real first request is «loading»: a request paused without network would
 * otherwise say «Cargando cliente…» forever, so it counts as an error.
 */
export function getCustomerNamesStatus({
  hasData,
  isPending,
  isError,
  fetchStatus,
}: CustomerNamesQueryState): CustomerNamesStatus {
  if (hasData) {
    return "ready";
  }

  if (isPending && fetchStatus !== "paused" && !isError) {
    return "loading";
  }

  return "error";
}

export type SaleListUserOption = {
  id: string;
  name: string;
};

export type SaleListTotals = {
  /** Sales that are not cancelled. */
  salesCount: number;
  cancelledSalesCount: number;
  /** Paid so far towards the listed sales, any method and any date. */
  paidAmount: number;
  /** Balance still owed on the listed sales. */
  pendingAmount: number;
};

/** Value of the "all users" option of the user filter. */
export const ALL_USERS = "all";

/** Short readable id of a user or cash register, which have no number. */
export function getShortId(id: string): string {
  return id.slice(0, 8).toUpperCase();
}

export function getSalePaymentTypeLabel(paymentType: SalePaymentType): string {
  return paymentType === "INSTALLMENTS" ? "Abonos" : "Contado";
}

/**
 * Paid so far towards a sale: total minus its pending balance. Cancelled
 * sales count as zero, like the cash register, which excludes their payments.
 */
export function getSalePaidAmount(sale: SaleSummaryOutput): number {
  if (sale.status === "CANCELLED") {
    return 0;
  }

  return Math.max(0, sale.total - sale.pendingBalance);
}

type SaleCustomerNames = Pick<SaleListRow, "customerName" | "customerDisplayName">;

function getCustomerNames(
  customerId: string | null,
  customersById: Map<string, Customer>,
  customerNamesStatus: CustomerNamesStatus,
): SaleCustomerNames {
  const customer = customerId ? customersById.get(customerId) : undefined;

  if (customer) {
    return {
      customerName: getCustomerFullName(customer),
      customerDisplayName: getCustomerDisplayName(customer),
    };
  }

  const placeholder = !customerId
    ? "Sin cliente"
    : customerNamesStatus === "loading"
      ? "Cargando cliente…"
      : "Cliente no disponible";

  return { customerName: placeholder, customerDisplayName: placeholder };
}

export function buildSaleListRows(
  sales: SaleSummaryOutput[],
  customersById: Map<string, Customer>,
  customerNamesStatus: CustomerNamesStatus = "ready",
): SaleListRow[] {
  return sales.map((sale) => ({
    ...sale,
    createdAtDate: parseApiDate(sale.createdAt),
    ...getCustomerNames(sale.customerId, customersById, customerNamesStatus),
  }));
}

export function summarizeSaleListRows(
  sales: SaleSummaryOutput[],
): SaleListTotals {
  return sales.reduce<SaleListTotals>(
    (totals, sale) => {
      if (sale.status === "CANCELLED") {
        return {
          ...totals,
          cancelledSalesCount: totals.cancelledSalesCount + 1,
        };
      }

      return {
        ...totals,
        salesCount: totals.salesCount + 1,
        paidAmount: totals.paidAmount + getSalePaidAmount(sale),
        pendingAmount: totals.pendingAmount + Math.max(0, sale.pendingBalance),
      };
    },
    { salesCount: 0, cancelledSalesCount: 0, paidAmount: 0, pendingAmount: 0 },
  );
}

/** Name shown for a user other than the session user (no users list exists). */
export function getSaleUserFallbackName(userId: string): string {
  return `Usuario ${getShortId(userId)}`;
}

/**
 * Options of the «Usuario» filter. The backend exposes no users list: the
 * session user and the `userId`s present in the sales are combined.
 */
export function buildSaleListUserOptions(
  sales: SaleSummaryOutput[],
  currentUser: AuthUser | null,
  selectedUserId: string = ALL_USERS,
): SaleListUserOption[] {
  const userNamesById = new Map<string, string>();

  if (currentUser) {
    userNamesById.set(currentUser.id, formatPersonName(currentUser.name));
  }

  for (const sale of sales) {
    if (!userNamesById.has(sale.userId)) {
      userNamesById.set(sale.userId, getSaleUserFallbackName(sale.userId));
    }
  }

  if (selectedUserId !== ALL_USERS && !userNamesById.has(selectedUserId)) {
    userNamesById.set(selectedUserId, getSaleUserFallbackName(selectedUserId));
  }

  return [
    { id: ALL_USERS, name: "Todos" },
    ...Array.from(userNamesById, ([id, name]) => ({ id, name })),
  ];
}
