const PRODUCTS_ROOT_KEY = ["products"] as const;
const INVENTORY_MOVEMENTS_ROOT_KEY = ["inventory-movements"] as const;
const OPEN_CASH_REGISTER_KEY = ["cash-registers", "open"] as const;
const CASH_REGISTER_HISTORY_KEY = ["cash-registers", "history"] as const;
const MEMBERSHIPS_DIRECTORY_KEY = ["memberships", "directory"] as const;
const SALES_ROOT_KEY = ["sales"] as const;
const SALES_LIST_KEY = ["sales", "list"] as const;
const DASHBOARD_ROOT_KEY = ["dashboard"] as const;

/**
 * Centralized React Query keys: the single source of truth. Feature constants
 * (e.g. `PRODUCTS_QUERY_KEY`) are aliases of these, so cache invalidation keeps
 * matching. `shared` never imports a feature.
 */
export const queryKeys = {
  categories: {
    all: ["categories"] as const,
  },
  customers: {
    all: ["customers"] as const,
    /** Customer history (`CustomerHistory`) of the customer page. */
    detail: (id: string) => ["customers", "detail", id] as const,
    /** Plain customer (`Customer`, `GET /customers/:id`). */
    byId: (id: string) => ["customers", "by-id", id] as const,
  },
  plans: {
    all: ["plans"] as const,
  },
  memberships: {
    all: ["memberships"] as const,
    /** Without filters it is the prefix to invalidate; with filters, the query key. */
    directory: <TFilters>(filters?: TFilters) =>
      filters === undefined
        ? MEMBERSHIPS_DIRECTORY_KEY
        : ([...MEMBERSHIPS_DIRECTORY_KEY, filters] as const),
  },
  products: {
    all: PRODUCTS_ROOT_KEY,
  },
  inventory: {
    /** Prefix shared by every inventory-movements query. */
    all: INVENTORY_MOVEMENTS_ROOT_KEY,
    /** Without filters it is the prefix to invalidate; with filters, the query key. */
    movements: <TFilters>(filters?: TFilters) =>
      filters === undefined
        ? INVENTORY_MOVEMENTS_ROOT_KEY
        : ([...INVENTORY_MOVEMENTS_ROOT_KEY, filters] as const),
  },
  cashRegisters: {
    all: ["cash-registers"] as const,
    open: () => OPEN_CASH_REGISTER_KEY,
    history: () => CASH_REGISTER_HISTORY_KEY,
    detail: (id: string) => ["cash-registers", "detail", id] as const,
    /** Summary + movements of one shift; under `all`, so sales mutations refresh it. */
    shift: (id: string) => ["cash-registers", "shift", id] as const,
  },
  sales: {
    all: SALES_ROOT_KEY,
    /** Without filters it is the prefix to invalidate; with filters, the query key. */
    list: <TFilters>(filters?: TFilters) =>
      filters === undefined
        ? SALES_LIST_KEY
        : ([...SALES_LIST_KEY, filters] as const),
    /** Full sale (`GET /sales/:id`). */
    detail: (id: string) => [...SALES_ROOT_KEY, "detail", id] as const,
  },
  dashboard: {
    all: DASHBOARD_ROOT_KEY,
    /** One key per widget; the period (and granularity) is part of the key. */
    summary: <TRange>(range: TRange) =>
      [...DASHBOARD_ROOT_KEY, "summary", range] as const,
    revenue: <TRange, TGranularity>(range: TRange, granularity: TGranularity) =>
      [...DASHBOARD_ROOT_KEY, "revenue", range, granularity] as const,
    paymentsByMethod: <TRange>(range: TRange) =>
      [...DASHBOARD_ROOT_KEY, "payments-by-method", range] as const,
    topProducts: <TRange>(range: TRange) =>
      [...DASHBOARD_ROOT_KEY, "top-products", range] as const,
    salesByCategory: <TRange>(range: TRange) =>
      [...DASHBOARD_ROOT_KEY, "sales-by-category", range] as const,
    newCustomers: <TRange, TGranularity>(range: TRange, granularity: TGranularity) =>
      [...DASHBOARD_ROOT_KEY, "new-customers", range, granularity] as const,
    /** Snapshot of today's inventory: it never depends on the period. */
    stock: () => [...DASHBOARD_ROOT_KEY, "stock"] as const,
    memberships: <TRange>(range: TRange) =>
      [...DASHBOARD_ROOT_KEY, "memberships", range] as const,
  },
} as const;
