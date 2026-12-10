import { queryKeys } from "@/shared/api/query-keys";

/**
 * Everything a new sale changes on the backend: the sales (list and detail),
 * product stock and its inventory movements, the membership created by a
 * plan, the customer's history and balance, and the open register's totals.
 */
export const SALE_AFFECTED_KEYS = [
  queryKeys.sales.all,
  queryKeys.products.all,
  queryKeys.inventory.all,
  queryKeys.memberships.all,
  queryKeys.customers.all,
  queryKeys.cashRegisters.all,
] as const;
