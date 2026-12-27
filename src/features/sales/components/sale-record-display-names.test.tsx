import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Customer } from "@/features/customers";
import { renderWithProviders } from "@/shared/test/render";

import { parseCreatedSaleResponse } from "../api/create-sale-response";
import { parseSaleDetailResponse } from "../api/sale-response";
import { buildCreatedSalePayload } from "../test/create-sale-fixtures";
import { buildSaleDetailPayload } from "../test/sale-detail-fixtures";
import { buildSaleListRows } from "../utils/sale-list";
import { SaleConfirmationSummary } from "./sale-confirmation-summary";
import { SaleCustomerValue } from "./sale-customer-value";
import { SaleLinesSection } from "./sale-lines-section";
import { SaleListTable } from "./sale-list-table";

const { getCustomerById } = vi.hoisted(() => ({ getCustomerById: vi.fn() }));

vi.mock("@/features/customers/api/customer.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/customers/api/customer.api")>()),
  getCustomerById,
}));

const shoutedCustomer: Customer = {
  id: "customer-1",
  firstName: "JUAN",
  lastName: "PÉREZ",
  email: null,
  phone: null,
  status: true,
};

beforeEach(() => {
  vi.clearAllMocks();
  getCustomerById.mockResolvedValue(shoutedCustomer);
});

describe("SaleLinesSection - display names", () => {
  it("shows each line description in sentence case", () => {
    const sale = parseSaleDetailResponse(buildSaleDetailPayload());
    const saleItems = [
      { ...sale.items[0], description: "PROTEÍNA WHEY" },
      { ...sale.items[1], description: "PLAN MENSUAL" },
    ];

    renderWithProviders(<SaleLinesSection saleItems={saleItems} />);

    expect(screen.getByRole("cell", { name: "Proteína whey" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "Plan mensual" })).toBeInTheDocument();
  });
});

describe("SaleConfirmationSummary - display names", () => {
  it("lists the sold lines in sentence case and keeps intentional mixed case", () => {
    const createdSale = parseCreatedSaleResponse(
      buildCreatedSalePayload({
        items: [
          { productId: "product-1", planId: null, description: "PROTEÍNA WHEY", quantity: 1, unitPrice: 6_000, subtotal: 6_000 },
          { productId: null, planId: "plan-1", description: "CrossFit", quantity: 1, unitPrice: 80_000, subtotal: 80_000 },
        ],
      }),
    );

    renderWithProviders(<SaleConfirmationSummary createdSale={createdSale} expectedTotal={createdSale.total} />);

    const soldLines = screen.getByRole("list", { name: "Productos vendidos" });
    expect(within(soldLines).getByText("Proteína whey")).toBeInTheDocument();
    expect(within(soldLines).getByText("CrossFit")).toBeInTheDocument();
  });
});

describe("SaleCustomerValue - display names", () => {
  it("links the customer by the formatted name", async () => {
    renderWithProviders(<SaleCustomerValue customerId="customer-1" />);

    expect(await screen.findByRole("link", { name: "Juan Pérez" })).toBeInTheDocument();
  });
});

describe("SaleListTable - display names", () => {
  it("shows the customer column in sentence case", () => {
    const rows = buildSaleListRows(
      [
        {
          id: "sale-1",
          cashRegisterId: "cash-1",
          userId: "user-1",
          customerId: "customer-1",
          paymentType: "CASH",
          status: "PAID",
          total: 100_000,
          pendingBalance: 0,
          createdAt: "2026-12-06T15:00:00.000Z",
          cancelledAt: null,
          cancelledById: null,
          cancellationReason: null,
          saleNumber: 45,
        },
      ],
      new Map([["customer-1", shoutedCustomer]]),
    );

    renderWithProviders(
      <SaleListTable
        rows={rows}
        isRefreshing={false}
        filterSignature="today"
        hasFilters={false}
        onClearFilters={vi.fn()}
        onShowPreviousDay={vi.fn()}
      />,
    );

    expect(screen.getAllByText("Juan Pérez").length).toBeGreaterThan(0);
    expect(screen.queryByText("JUAN PÉREZ")).not.toBeInTheDocument();
  });
});
