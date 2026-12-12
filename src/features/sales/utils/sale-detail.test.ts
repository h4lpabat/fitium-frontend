import { describe, expect, it } from "vitest";

import { parseSaleDetailResponse } from "../api/sale-response";
import { buildSaleDetailPayload } from "../test/sale-detail-fixtures";
import {
  getSaleAttendeeName,
  getSaleCashRegisterLabel,
  getSaleMembershipPlanName,
  getSalePaymentMethodLabel,
  getSaleRegisteredPaymentsAmount,
  sortPaymentsNewestFirst,
} from "./sale-detail";

const sale = parseSaleDetailResponse(buildSaleDetailPayload());

describe("sale-detail utils", () => {
  it("adds up the registered payments", () => {
    expect(getSaleRegisteredPaymentsAmount(sale.payments)).toBe(80_000);
    expect(getSaleRegisteredPaymentsAmount([])).toBe(0);
  });

  it("names the session user and falls back to the short id for others", () => {
    const currentUser = { id: "user-1", name: "Ana Pérez" };

    expect(getSaleAttendeeName("user-1", currentUser)).toBe("Ana Pérez");
    expect(getSaleAttendeeName("abcdef123456", currentUser)).toBe(
      "Usuario ABCDEF12",
    );
    expect(getSaleAttendeeName("abcdef123456", null)).toBe("Usuario ABCDEF12");
  });

  it("shows the session user and the plan name in sentence case", () => {
    const shoutedSale = parseSaleDetailResponse(
      buildSaleDetailPayload({
        items: [{ ...buildSaleDetailPayload().items[1], description: "PLAN MENSUAL" }],
      }),
    );

    expect(getSaleAttendeeName("user-1", { id: "user-1", name: "JUAN PÉREZ" })).toBe("Juan Pérez");
    expect(getSaleMembershipPlanName(shoutedSale.items, "plan-1")).toBe("Plan mensual");
    expect(getSaleMembershipPlanName(shoutedSale.items, "plan-unknown")).toBe("Plan de membresía");
  });

  it("labels the cash register with its short id", () => {
    expect(getSaleCashRegisterLabel("cash1234abcd")).toBe("#CASH1234");
  });

  it("labels each payment method in Spanish", () => {
    expect(getSalePaymentMethodLabel("CASH")).toBe("Efectivo");
    expect(getSalePaymentMethodLabel("CARD")).toBe("Tarjeta");
    expect(getSalePaymentMethodLabel("TRANSFER")).toBe("Transferencia");
  });

  it("names the membership plan from the sale line that sold it", () => {
    expect(getSaleMembershipPlanName(sale.items, "plan-1")).toBe(
      "Plan mensual",
    );
    expect(getSaleMembershipPlanName(sale.items, "plan-unknown")).toBe(
      "Plan de membresía",
    );
  });

  it("orders payments newest first without mutating the input, undated last", () => {
    const payments = [
      { ...sale.payments[0], id: "old", createdAt: "2026-12-01T15:00:00.000Z" },
      { ...sale.payments[0], id: "undated", createdAt: null },
      { ...sale.payments[0], id: "new", createdAt: "2026-12-02T16:00:00.000Z" },
    ];

    expect(
      sortPaymentsNewestFirst(payments).map((payment) => payment.id),
    ).toEqual(["new", "old", "undated"]);
    expect(payments.map((payment) => payment.id)).toEqual([
      "old",
      "undated",
      "new",
    ]);
  });
});
