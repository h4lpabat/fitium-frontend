import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useAuthStore } from "@/features/auth";
import { renderWithProviders } from "@/shared/test/render";

import { SalesListPage } from "./sales-list-page";

const { getAllSales, getCustomers, getCashRegisters } = vi.hoisted(() => ({
  getAllSales: vi.fn(),
  getCustomers: vi.fn(),
  getCashRegisters: vi.fn(),
}));

vi.mock("@/features/sales/api/sale.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/sales/api/sale.api")>()),
  getAllSales,
}));

vi.mock("@/features/customers/api/customer.api", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("@/features/customers/api/customer.api")
  >()),
  getCustomers,
}));

vi.mock(
  "@/features/cash-register/api/cash-register.api",
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import("@/features/cash-register/api/cash-register.api")
    >()),
    getCashRegisters,
  }),
);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-08T03:00:00Z"));
  vi.clearAllMocks();
  useAuthStore.setState({
    accessToken: "access",
    refreshToken: "refresh",
    user: { id: "user-1", name: "Ana Pérez" },
  });
  getCustomers.mockResolvedValue([
    {
      id: "customer-1",
      firstName: "Juan",
      lastName: "PÉREZ",
      email: null,
      phone: null,
      status: true,
    },
  ]);
  getCashRegisters.mockResolvedValue([
    {
      id: "cash-1",
      registerNumber: 12,
      initialAmount: 0,
      openedAt: "2026-12-07T12:00:00.000Z",
      status: "OPEN",
    },
  ]);
  getAllSales.mockResolvedValue([
    {
      id: "sale-1",
      cashRegisterId: "cash-1",
      userId: "user-1",
      customerId: "customer-1",
      paymentType: "CASH",
      status: "PAID",
      total: 100_000,
      pendingBalance: 0,
      createdAt: "2026-12-07T15:00:00.000Z",
      cancelledAt: null,
      cancelledById: null,
      cancellationReason: null,
      saleNumber: 45,
    },
  ]);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("SalesListPage - customer display names", () => {
  it("formats each part of the customer name in the customer column", async () => {
    renderWithProviders(<SalesListPage />, { route: "/ventas", path: "/ventas" });

    const table = await screen.findByRole("table", {
      name: "Lista de ventas del día",
    });

    expect(await within(table).findByText("Juan Pérez")).toBeInTheDocument();
    expect(within(table).queryByText("Juan PÉREZ")).not.toBeInTheDocument();
  });
});
