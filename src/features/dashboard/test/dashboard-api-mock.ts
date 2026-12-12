import { vi } from "vitest";

import {
  buildMembershipsOverview,
  buildNewCustomers,
  buildPaymentsByMethod,
  buildRevenueSeries,
  buildSalesByCategory,
  buildStockOverview,
  buildSummary,
  buildTopProducts,
} from "./dashboard-fixtures";

/** Mocks of `../api/dashboard.api`; register them with `vi.mock` in the test file. */
export const dashboardApiMock = {
  getDashboardSummary: vi.fn(),
  getDashboardRevenue: vi.fn(),
  getDashboardPaymentsByMethod: vi.fn(),
  getDashboardTopProducts: vi.fn(),
  getDashboardSalesByCategory: vi.fn(),
  getDashboardNewCustomers: vi.fn(),
  getDashboardStock: vi.fn(),
  getDashboardMemberships: vi.fn(),
};

/** Every widget answers with its default fixture. */
export function resolveEveryWidget() {
  dashboardApiMock.getDashboardSummary.mockResolvedValue(buildSummary());
  dashboardApiMock.getDashboardRevenue.mockResolvedValue(buildRevenueSeries());
  dashboardApiMock.getDashboardPaymentsByMethod.mockResolvedValue(buildPaymentsByMethod());
  dashboardApiMock.getDashboardTopProducts.mockResolvedValue(buildTopProducts());
  dashboardApiMock.getDashboardSalesByCategory.mockResolvedValue(buildSalesByCategory());
  dashboardApiMock.getDashboardNewCustomers.mockResolvedValue(buildNewCustomers());
  dashboardApiMock.getDashboardStock.mockResolvedValue(buildStockOverview());
  dashboardApiMock.getDashboardMemberships.mockResolvedValue(buildMembershipsOverview());
}
