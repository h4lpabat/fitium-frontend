import { describe, expectTypeOf, it } from "vitest";

import type { SaleAttempt } from "../hooks/sale-attempt-store";
import type { SelectablePaymentMethod } from "../types/payment-method";
import type { CreateSaleRequest } from "./create-sale.api";
import type { RegisterPaymentInput } from "./register-payment.api";
import type { PaymentMethod } from "./register-payment-response";

type CashSaleBody = Extract<CreateSaleRequest, { paymentType: "CASH" }>["body"];
type InstallmentsSaleBody = Extract<CreateSaleRequest, { paymentType: "INSTALLMENTS" }>["body"];
type StoredCashSaleBody = Extract<SaleAttempt["request"], { paymentType: "CASH" }>["body"];

// Checked by `tsc`: each `@ts-expect-error` fails the build if CARD compiles.
// @ts-expect-error CARD can no longer be sent in a new cash sale.
const cardCashSale: CreateSaleRequest = { paymentType: "CASH", body: { cashRegisterId: "register-1", items: [], paymentMethod: "CARD" } };
const cardInstallmentsSale: CreateSaleRequest = {
  paymentType: "INSTALLMENTS",
  // @ts-expect-error CARD can no longer pay the initial payment of an installments sale.
  body: { cashRegisterId: "register-1", customerId: "customer-1", items: [], initialPayment: { amount: 1_000, method: "CARD" } },
};
// @ts-expect-error CARD can no longer be sent in a new payment.
const cardPayment: RegisterPaymentInput = { saleId: "sale-1", amount: 1_000, method: "CARD" };

describe("payment method of the write requests", () => {
  it("only allows cash or transfer in new sales and payments", () => {
    expectTypeOf<CashSaleBody["paymentMethod"]>().toEqualTypeOf<SelectablePaymentMethod>();
    expectTypeOf<NonNullable<InstallmentsSaleBody["initialPayment"]>["method"]>().toEqualTypeOf<SelectablePaymentMethod>();
    expectTypeOf<RegisterPaymentInput["method"]>().toEqualTypeOf<SelectablePaymentMethod>();
    expectTypeOf([cardCashSale, cardInstallmentsSale, cardPayment]).not.toBeNever();
  });

  it("still reads a stored sale attempt paid by card", () => {
    expectTypeOf<StoredCashSaleBody["paymentMethod"]>().toEqualTypeOf<PaymentMethod>();
  });
});
