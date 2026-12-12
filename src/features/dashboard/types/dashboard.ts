/** Ranges and shapes returned by `GET /dashboard/*` (backend contract). Money is integer COP. */

export type DashboardGranularity = "day" | "week" | "month";

export type DashboardPaymentMethod = "CASH" | "CARD" | "TRANSFER";

/** Bogota calendar days (`YYYY-MM-DD`), both ends inclusive; not instants. */
export type DashboardPeriod = {
  startDate: string;
  endDate: string;
};

/** Common filter of the endpoints that take a period. */
export type DashboardRangeFilters = DashboardPeriod;

/** Period picked on screen: 7, 30 or 90 days ending today. */
export type DashboardPreset = "7d" | "30d" | "90d";

export type DashboardSummary = {
  period: DashboardPeriod;
  previousPeriod: DashboardPeriod;
  revenue: {
    paymentsReceived: number;
    salesTotal: number;
    pendingBalance: number;
    previousPaymentsReceived: number;
    previousSalesTotal: number;
    /** `null` when the previous value was 0 (no base to compare). */
    paymentsReceivedChangePct: number | null;
    salesTotalChangePct: number | null;
  };
  sales: {
    count: number;
    paidCount: number;
    pendingCount: number;
    cancelledCount: number;
    averageTicket: number;
    previousCount: number;
    countChangePct: number | null;
  };
  customers: {
    newCount: number;
    previousNewCount: number;
    newCountChangePct: number | null;
  };
  accountsReceivable: number;
  memberships: {
    /** Distinct customers with access today. */
    activeCount: number;
    /** Customers whose access ends within 7 days and who have not renewed. */
    expiringSoonCount: number;
  };
  stock: {
    totalProducts: number;
    activeProducts: number;
    outOfStockCount: number;
    lowStockCount: number;
    inventoryValue: number;
    lowStockThreshold: number;
  };
};

export type RevenueSeriesPoint = {
  /** Bucket start: a Monday (week) or the 1st (month) may precede the period. */
  date: string;
  payments: number;
  salesTotal: number;
  salesCount: number;
};

export type RevenueSeries = {
  period: DashboardPeriod;
  granularity: DashboardGranularity;
  points: RevenueSeriesPoint[];
  totals: {
    payments: number;
    salesTotal: number;
    salesCount: number;
  };
};

export type PaymentMethodTotal = {
  method: DashboardPaymentMethod;
  amount: number;
  count: number;
  percentage: number;
};

export type PaymentsByMethod = {
  period: DashboardPeriod;
  total: number;
  count: number;
  methods: PaymentMethodTotal[];
};

export type TopProduct = {
  productId: string;
  name: string;
  quantity: number;
  revenue: number;
};

export type TopProducts = {
  period: DashboardPeriod;
  limit: number;
  items: TopProduct[];
};

export type CategorySale = {
  categoryId: string;
  name: string;
  quantity: number;
  revenue: number;
};

export type SalesByCategory = {
  period: DashboardPeriod;
  items: CategorySale[];
};

export type NewCustomersPoint = {
  date: string;
  count: number;
};

export type NewCustomersSeries = {
  period: DashboardPeriod;
  granularity: DashboardGranularity;
  total: number;
  points: NewCustomersPoint[];
};

export type LowStockProduct = {
  id: string;
  name: string;
  stock: number;
  price: number;
  categoryName: string;
};

export type StockOverview = {
  threshold: number;
  totalProducts: number;
  activeProducts: number;
  outOfStockCount: number;
  /** Active products with 1..threshold units (out-of-stock excluded). */
  lowStockCount: number;
  inventoryValue: number;
  /** Out-of-stock first, then low stock; capped by the requested limit. */
  lowStock: LowStockProduct[];
};

export type PlanRevenue = {
  planId: string;
  name: string;
  count: number;
  revenue: number;
};

export type MembershipsOverview = {
  period: DashboardPeriod;
  activeCount: number;
  expiringSoonCount: number;
  expiringSoonDays: number;
  newCount: number;
  cancelledCount: number;
  revenueByPlan: PlanRevenue[];
};
