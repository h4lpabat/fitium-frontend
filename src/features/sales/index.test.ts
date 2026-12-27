import { describe, expect, it } from "vitest";

import * as salesPublicApi from "@/features/sales";

import { getPayments } from "./api/payment-list.api";
import { getAllSalesWithConsistency } from "./api/sale.api";
import { getSalePaymentMethodLabel } from "./utils/sale-detail";
import { formatSaleNumber } from "./utils/sale-number";

describe("sales public index", () => {
  it("exposes the sales and payments readers other features reuse (cash-register shift)", () => {
    expect(salesPublicApi.getAllSalesWithConsistency).toBe(
      getAllSalesWithConsistency,
    );
    // Minimal surface: one sales reader, the one that reports consistency.
    expect("getAllSales" in salesPublicApi).toBe(false);
    expect(salesPublicApi.getPayments).toBe(getPayments);
    expect(salesPublicApi.formatSaleNumber).toBe(formatSaleNumber);
    expect(salesPublicApi.getSalePaymentMethodLabel).toBe(
      getSalePaymentMethodLabel,
    );
  });
});
