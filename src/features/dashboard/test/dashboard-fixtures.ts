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

export const fixturePeriod = { startDate: "2026-11-12", endDate: "2026-12-11" };

export function buildSummary(overrides: Partial<DashboardSummary> = {}): DashboardSummary {
  return {
    period: fixturePeriod,
    previousPeriod: { startDate: "2026-10-13", endDate: "2026-11-11" },
    revenue: {
      paymentsReceived: 1_500_000,
      salesTotal: 2_000_000,
      pendingBalance: 500_000,
      previousPaymentsReceived: 1_200_000,
      previousSalesTotal: 0,
      paymentsReceivedChangePct: 25,
      salesTotalChangePct: null,
    },
    sales: {
      count: 8,
      paidCount: 6,
      pendingCount: 2,
      cancelledCount: 1,
      averageTicket: 250_000,
      previousCount: 7,
      countChangePct: -12.5,
    },
    customers: { newCount: 4, previousNewCount: 2, newCountChangePct: 100 },
    accountsReceivable: 750_000,
    memberships: { activeCount: 30, expiringSoonCount: 3 },
    stock: {
      totalProducts: 20,
      activeProducts: 18,
      outOfStockCount: 2,
      lowStockCount: 3,
      inventoryValue: 4_500_000,
      lowStockThreshold: 5,
    },
    ...overrides,
  };
}

export function buildRevenueSeries(overrides: Partial<RevenueSeries> = {}): RevenueSeries {
  return {
    period: fixturePeriod,
    granularity: "day",
    points: [
      { date: "2026-11-12", payments: 100_000, salesTotal: 150_000, salesCount: 1 },
      { date: "2026-11-13", payments: 0, salesTotal: 0, salesCount: 0 },
    ],
    totals: { payments: 100_000, salesTotal: 150_000, salesCount: 1 },
    ...overrides,
  };
}

export function buildPaymentsByMethod(
  overrides: Partial<PaymentsByMethod> = {},
): PaymentsByMethod {
  return {
    period: fixturePeriod,
    total: 1_100_000,
    count: 6,
    methods: [
      { method: "CASH", amount: 900_000, count: 5, percentage: 81.82 },
      { method: "CARD", amount: 0, count: 0, percentage: 0 },
      { method: "TRANSFER", amount: 200_000, count: 1, percentage: 18.18 },
    ],
    ...overrides,
  };
}

export function buildTopProducts(overrides: Partial<TopProducts> = {}): TopProducts {
  return {
    period: fixturePeriod,
    limit: 5,
    items: [{ productId: "p1", name: "Proteína", quantity: 7, revenue: 350_000 }],
    ...overrides,
  };
}

export function buildSalesByCategory(
  overrides: Partial<SalesByCategory> = {},
): SalesByCategory {
  return {
    period: fixturePeriod,
    items: [{ categoryId: "c1", name: "Suplementos", quantity: 7, revenue: 350_000 }],
    ...overrides,
  };
}

export function buildNewCustomers(
  overrides: Partial<NewCustomersSeries> = {},
): NewCustomersSeries {
  return {
    period: fixturePeriod,
    granularity: "day",
    total: 4,
    points: [
      { date: "2026-11-12", count: 1 },
      { date: "2026-11-13", count: 3 },
    ],
    ...overrides,
  };
}

export function buildStockOverview(overrides: Partial<StockOverview> = {}): StockOverview {
  return {
    threshold: 5,
    totalProducts: 20,
    activeProducts: 18,
    outOfStockCount: 1,
    lowStockCount: 1,
    inventoryValue: 4_500_000,
    lowStock: [
      { id: "s1", name: "Agua", stock: 0, price: 2_000, categoryName: "Bebidas" },
      { id: "s2", name: "Barra", stock: 3, price: 5_000, categoryName: "Snacks" },
    ],
    ...overrides,
  };
}

export function buildMembershipsOverview(
  overrides: Partial<MembershipsOverview> = {},
): MembershipsOverview {
  return {
    period: fixturePeriod,
    activeCount: 30,
    expiringSoonCount: 3,
    expiringSoonDays: 7,
    newCount: 5,
    cancelledCount: 1,
    revenueByPlan: [{ planId: "pl1", name: "Mensual", count: 5, revenue: 400_000 }],
    ...overrides,
  };
}
