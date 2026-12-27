import { describe, expect, it } from "vitest";

import type { Customer } from "@/features/customers/types/customer";

import type { SaleSummaryOutput } from "../api/sale-response";
import {
  buildSaleListRows,
  buildSaleListUserOptions,
  getCustomerNamesStatus,
  getSalePaidAmount,
  getSalePaymentTypeLabel,
  getShortId,
  summarizeSaleListRows,
} from "./sale-list";

const customer: Customer = {
  id: "customer-1",
  firstName: "María",
  lastName: "López",
  email: null,
  phone: null,
  status: true,
};

function buildSale(
  overrides: Partial<SaleSummaryOutput> = {},
): SaleSummaryOutput {
  return {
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
    ...overrides,
  };
}

describe("sale-list utils", () => {
  it("paid amount is total minus pending balance, and zero for cancelled sales", () => {
    expect(getSalePaidAmount(buildSale())).toBe(100_000);
    expect(
      getSalePaidAmount(
        buildSale({
          paymentType: "INSTALLMENTS",
          status: "PENDING",
          pendingBalance: 30_000,
        }),
      ),
    ).toBe(70_000);
    // The cash register excludes payments of cancelled sales as well.
    expect(
      getSalePaidAmount(buildSale({ status: "CANCELLED", pendingBalance: 0 })),
    ).toBe(0);
  });

  it("summarizes valid sales, cancelled sales, paid and pending amounts", () => {
    const totals = summarizeSaleListRows([
      buildSale(),
      buildSale({
        id: "sale-2",
        paymentType: "INSTALLMENTS",
        status: "PENDING",
        total: 50_000,
        pendingBalance: 20_000,
      }),
      buildSale({ id: "sale-3", status: "CANCELLED", total: 40_000 }),
    ]);

    expect(totals).toEqual({
      salesCount: 2,
      cancelledSalesCount: 1,
      paidAmount: 130_000,
      pendingAmount: 20_000,
    });
  });

  it("resolves the customer name and says so when there is no customer", () => {
    const rows = buildSaleListRows(
      [
        buildSale(),
        buildSale({ id: "sale-2", customerId: null }),
        buildSale({ id: "sale-3", customerId: "customer-missing" }),
      ],
      new Map([[customer.id, customer]]),
    );

    expect(rows.map((row) => row.customerName)).toEqual([
      "María López",
      "Sin cliente",
      "Cliente no disponible",
    ]);
    expect(rows[0].createdAtDate?.toISOString()).toBe(
      "2026-12-06T15:00:00.000Z",
    );
  });

  it("while the customers load, names say so instead of «Cliente no disponible»", () => {
    const rows = buildSaleListRows(
      [buildSale(), buildSale({ id: "sale-2", customerId: null })],
      new Map(),
      "loading",
    );

    expect(rows.map((row) => row.customerName)).toEqual([
      "Cargando cliente…",
      "Sin cliente",
    ]);
  });

  it("customer names status: loading only while really fetching for the first time", () => {
    const firstFetch = {
      hasData: false,
      isPending: true,
      isError: false,
      fetchStatus: "fetching",
    } as const;

    expect(getCustomerNamesStatus(firstFetch)).toBe("loading");
    // R2: paused without network is not «loading» forever.
    expect(
      getCustomerNamesStatus({ ...firstFetch, fetchStatus: "paused" }),
    ).toBe("error");
    expect(
      getCustomerNamesStatus({
        hasData: false,
        isPending: false,
        isError: true,
        fetchStatus: "idle",
      }),
    ).toBe("error");
    // R1: a failed refresh with names already loaded is not an error.
    expect(
      getCustomerNamesStatus({
        hasData: true,
        isPending: false,
        isError: true,
        fetchStatus: "idle",
      }),
    ).toBe("ready");
    expect(
      getCustomerNamesStatus({
        hasData: true,
        isPending: false,
        isError: false,
        fetchStatus: "idle",
      }),
    ).toBe("ready");
  });

  it("builds user options from the session and the users in the sales", () => {
    const options = buildSaleListUserOptions(
      [buildSale(), buildSale({ id: "sale-2", userId: "user-2" })],
      { id: "user-1", name: "Ana Pérez" },
      "user-3",
    );

    expect(options).toEqual([
      { id: "all", name: "Todos" },
      { id: "user-1", name: "Ana Pérez" },
      { id: "user-2", name: "Usuario USER-2" },
      { id: "user-3", name: "Usuario USER-3" },
    ]);
  });

  it("labels the session user option in sentence case and keeps its id as value", () => {
    const options = buildSaleListUserOptions([buildSale()], { id: "user-1", name: "JUAN PÉREZ" });

    expect(options).toEqual([
      { id: "all", name: "Todos" },
      { id: "user-1", name: "Juan Pérez" },
    ]);
  });

  it("labels the payment type and shortens the sale id", () => {
    expect(getSalePaymentTypeLabel("CASH")).toBe("Contado");
    expect(getSalePaymentTypeLabel("INSTALLMENTS")).toBe("Abonos");
    expect(getShortId("abcdef12-3456")).toBe("ABCDEF12");
  });
});
