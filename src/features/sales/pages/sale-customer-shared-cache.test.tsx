import { screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useAuthStore } from "@/features/auth";
import { CustomerDetail } from "@/features/customers/pages/customer-detail-page";
import { createTestQueryClient, renderWithProviders } from "@/shared/test/render";

import { parseSaleDetailResponse } from "../api/sale-response";
import { buildSaleDetailPayload } from "../test/sale-detail-fixtures";
import { SaleDetailPage } from "./sale-detail-page";

/**
 * Audit C-1: the sale detail (plain `Customer`) and the customer page
 * (`CustomerHistory`) used the same cache key. Both pages share ONE
 * QueryClient here, as in the app, and are visited in both orders.
 */

const { getSaleById, getCustomerById, getCustomerHistory } = vi.hoisted(
  () => ({
    getSaleById: vi.fn(),
    getCustomerById: vi.fn(),
    getCustomerHistory: vi.fn(),
  }),
);

vi.mock("@/features/sales/api/sale.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/sales/api/sale.api")>()),
  getSaleById,
}));

vi.mock("@/features/cash-register/api/cash-register.api", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("@/features/cash-register/api/cash-register.api")
  >()),
  getOpenCashRegister: vi.fn().mockResolvedValue(null),
}));

vi.mock("@/features/customers/api/customer.api", () => ({
  getCustomerById,
  getCustomerHistory,
  editCustomer: vi.fn(),
  createCustomer: vi.fn(),
  getCustomerErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

const customer = {
  id: "customer-1",
  firstName: "María",
  lastName: "López",
  email: "maria@fitium.app",
  phone: null,
  status: true,
};

const customerHistory = {
  customer,
  pendingBalance: 50_000,
  currentMembership: null,
  sales: [
    {
      id: "sale-1",
      createdAt: "2026-12-01T15:00:00.000Z",
      paymentType: "INSTALLMENTS" as const,
      total: 130_000,
      pendingBalance: 50_000,
      status: "PENDING" as const,
    },
  ],
};

function AppRoutes() {
  return (
    <Routes>
      <Route path="/ventas/:id" element={<SaleDetailPage />} />
      <Route path="/clientes/:id" element={<CustomerDetail />} />
    </Routes>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  useAuthStore.setState({
    accessToken: "access",
    refreshToken: "refresh",
    user: { id: "user-1", name: "Ana Pérez" },
  });
  getSaleById.mockResolvedValue(
    parseSaleDetailResponse(buildSaleDetailPayload()),
  );
  getCustomerById.mockResolvedValue(customer);
  getCustomerHistory.mockResolvedValue(customerHistory);
});

describe("sale detail and customer page share one cache", () => {
  it("opens the customer page from the sale detail without crashing", async () => {
    const { user } = renderWithProviders(<AppRoutes />, {
      route: "/ventas/sale-1",
    });

    await user.click(await screen.findByRole("link", { name: "María López" }));

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Historial de María López",
      }),
    ).toBeInTheDocument();
    expect(getCustomerHistory).toHaveBeenCalledWith("customer-1");
  });

  it("shows the right customer on the sale detail after visiting the customer page", async () => {
    const queryClient = createTestQueryClient();
    const customerPage = renderWithProviders(<AppRoutes />, {
      route: "/clientes/customer-1",
      queryClient,
    });

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Historial de María López",
      }),
    ).toBeInTheDocument();
    customerPage.unmount();

    renderWithProviders(<AppRoutes />, { route: "/ventas/sale-1", queryClient });

    expect(
      await screen.findByRole("link", { name: "María López" }),
    ).toHaveAttribute("href", "/clientes/customer-1");
    expect(screen.queryByText(/undefined/)).not.toBeInTheDocument();
  });
});
