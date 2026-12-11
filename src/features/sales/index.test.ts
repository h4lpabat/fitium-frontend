import { describe, expect, it } from "vitest";

import * as salesPublicApi from "@/features/sales";

import { getPayments } from "./api/payment-list.api";
import { getAllSales } from "./api/sale.api";
import { getSalePaymentMethodLabel } from "./utils/sale-detail";
import { getSaleShortNumber } from "./utils/sale-list";

describe("sales public index", () => {
  it("exposes the sales and payments readers other features reuse (cash-register shift)", () => {
    expect(salesPublicApi.getAllSales).toBe(getAllSales);
    expect(salesPublicApi.getPayments).toBe(getPayments);
    expect(salesPublicApi.getSaleShortNumber).toBe(getSaleShortNumber);
    expect(salesPublicApi.getSalePaymentMethodLabel).toBe(
      getSalePaymentMethodLabel,
    );
  });
});
