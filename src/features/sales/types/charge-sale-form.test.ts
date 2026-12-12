import { describe, expect, it } from "vitest";

import { formatCurrency } from "@/shared/utils/format";

import { CUSTOMER_ID, OPEN_REGISTER_ID } from "../test/create-sale-fixtures";
import { WATER_PRODUCT_ID } from "../test/sale-cart-fixtures";
import {
  EMPTY_CHARGE_SALE_FORM_VALUES,
  buildCreateSaleRequest,
  createChargeSaleFormSchema,
  getPendingBalance,
  type ChargeSaleFormValues,
} from "./charge-sale-form";

const TOTAL = 86_000;

function validate(
  values: Partial<ChargeSaleFormValues>,
  options: { total?: number; hasPlan?: boolean } = {},
) {
  const schema = createChargeSaleFormSchema({
    total: options.total ?? TOTAL,
    hasPlan: options.hasPlan ?? false,
  });
  const parsed = schema.safeParse({ ...EMPTY_CHARGE_SALE_FORM_VALUES, ...values });

  return parsed.success
    ? {}
    : Object.fromEntries(parsed.error.issues.map((issue) => [issue.path.join("."), issue.message]));
}

describe("createChargeSaleFormSchema", () => {
  it("accepts cash and transfer as the payment method", () => {
    expect(validate({ method: "CASH" })).toEqual({});
    expect(validate({ method: "TRANSFER" })).toEqual({});
  });

  it("rejects a stale card method with a Spanish explanation", () => {
    expect(validate({ method: "CARD" } as unknown as Partial<ChargeSaleFormValues>)).toEqual({
      method: "El pago con tarjeta ya no se acepta. Elige Efectivo o Transferencia.",
    });
  });

  it("rejects an unknown payment method", () => {
    expect(validate({ method: "CHECK" } as unknown as Partial<ChargeSaleFormValues>)).toEqual({
      method: "Elige cómo paga el cliente.",
    });
  });

  it("accepts a cash sale without customer when it has no plan", () => {
    expect(validate({ paymentType: "CASH" })).toEqual({});
  });

  it("requires a customer for a plan (also in cash) and for installments", () => {
    expect(validate({ paymentType: "CASH" }, { hasPlan: true })).toEqual({
      customerId: "Selecciona un cliente: la venta incluye un plan y la membresía es para él.",
    });
    expect(validate({ paymentType: "INSTALLMENTS" })).toEqual({
      customerId: "Selecciona un cliente: una venta a plazos queda a su nombre.",
    });
  });

  it("allows installments without an initial payment (backend makes it optional)", () => {
    expect(validate({ paymentType: "INSTALLMENTS", customerId: CUSTOMER_ID })).toEqual({});
  });

  it("requires a whole initial payment above zero and below the current total", () => {
    const installments = { paymentType: "INSTALLMENTS" as const, customerId: CUSTOMER_ID };

    expect(validate({ ...installments, initialPayment: 0 })).toEqual({
      initialPayment: "El abono debe ser mayor que cero.",
    });
    expect(validate({ ...installments, initialPayment: 10.5 })).toEqual({
      initialPayment: "El abono debe ser un número entero en pesos, sin centavos.",
    });
    expect(validate({ ...installments, initialPayment: TOTAL })).toEqual({
      initialPayment: `El abono debe ser menor que el total (${formatCurrency(TOTAL)}). Si paga todo, elige Contado.`,
    });
    expect(validate({ ...installments, initialPayment: TOTAL - 1 })).toEqual({});
  });

  it("ignores a written initial payment when the sale is cash", () => {
    expect(validate({ paymentType: "CASH", initialPayment: TOTAL * 2 })).toEqual({});
  });
});

describe("buildCreateSaleRequest", () => {
  const items = [{ productId: WATER_PRODUCT_ID, quantity: 2 }];

  it("builds a cash sale with the method, and the customer only when chosen", () => {
    expect(
      buildCreateSaleRequest(
        { ...EMPTY_CHARGE_SALE_FORM_VALUES, method: "TRANSFER" },
        OPEN_REGISTER_ID,
        items,
      ),
    ).toEqual({
      paymentType: "CASH",
      body: { cashRegisterId: OPEN_REGISTER_ID, items, paymentMethod: "TRANSFER" },
    });
  });

  it("builds an installments sale with the optional initial payment", () => {
    const values: ChargeSaleFormValues = {
      paymentType: "INSTALLMENTS",
      method: "TRANSFER",
      customerId: CUSTOMER_ID,
      initialPayment: 20_000,
    };

    expect(buildCreateSaleRequest(values, OPEN_REGISTER_ID, items)).toEqual({
      paymentType: "INSTALLMENTS",
      body: {
        cashRegisterId: OPEN_REGISTER_ID,
        customerId: CUSTOMER_ID,
        items,
        initialPayment: { amount: 20_000, method: "TRANSFER" },
      },
    });
    expect(
      buildCreateSaleRequest({ ...values, initialPayment: undefined }, OPEN_REGISTER_ID, items).body,
    ).not.toHaveProperty("initialPayment");
  });
});

describe("getPendingBalance", () => {
  it("never shows a negative balance", () => {
    expect(getPendingBalance(TOTAL, 20_000)).toBe(66_000);
    expect(getPendingBalance(TOTAL, undefined)).toBe(TOTAL);
    expect(getPendingBalance(TOTAL, TOTAL * 2)).toBe(0);
  });
});
