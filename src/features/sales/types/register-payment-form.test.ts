import { describe, expect, it } from "vitest";

import { formatCurrency } from "@/shared/utils/format";

import {
  EMPTY_REGISTER_PAYMENT_FORM_VALUES,
  createRegisterPaymentFormSchema,
} from "./register-payment-form";

const PENDING_BALANCE = 50_000;

function getFieldError(
  values: Record<string, unknown>,
  fieldName: "amount" | "method",
): string | undefined {
  const parsed = createRegisterPaymentFormSchema(PENDING_BALANCE).safeParse({
    ...EMPTY_REGISTER_PAYMENT_FORM_VALUES,
    ...values,
  });

  return parsed.success
    ? undefined
    : parsed.error.issues.find((issue) => issue.path[0] === fieldName)?.message;
}

describe("register payment form rules (backend CreatePaymentSchema + use case)", () => {
  it("starts empty and in cash", () => {
    expect(EMPTY_REGISTER_PAYMENT_FORM_VALUES).toEqual({
      amount: undefined,
      method: "CASH",
    });
  });

  it("asks for the amount", () => {
    expect(getFieldError({ amount: undefined }, "amount")).toBe(
      "Escribe el monto del abono.",
    );
  });

  it("explains text that is not a clear amount (the input yields NaN)", () => {
    expect(getFieldError({ amount: Number.NaN }, "amount")).toBe(
      "Escribe un monto válido en pesos enteros, sin centavos.",
    );
  });

  it("only accepts whole pesos", () => {
    expect(getFieldError({ amount: 1_000.5 }, "amount")).toBe(
      "El abono debe ser en pesos enteros, sin centavos.",
    );
  });

  it("asks for more than zero", () => {
    expect(getFieldError({ amount: 0 }, "amount")).toBe(
      "El abono debe ser mayor que cero.",
    );
    expect(getFieldError({ amount: -5_000 }, "amount")).toBe(
      "El abono debe ser mayor que cero.",
    );
  });

  it("does not allow more than the pending balance, and allows exactly it", () => {
    expect(getFieldError({ amount: PENDING_BALANCE + 1 }, "amount")).toBe(
      `El abono no puede superar el saldo pendiente (${formatCurrency(PENDING_BALANCE)}).`,
    );
    expect(getFieldError({ amount: PENDING_BALANCE }, "amount")).toBeUndefined();
    expect(getFieldError({ amount: 1 }, "amount")).toBeUndefined();
  });

  it("accepts only cash and transfer for a new payment", () => {
    for (const method of ["CASH", "TRANSFER"]) {
      expect(getFieldError({ amount: 1_000, method }, "method")).toBeUndefined();
    }
    expect(getFieldError({ amount: 1_000, method: "CARD" }, "method")).toBe(
      "El pago con tarjeta ya no se acepta. Elige Efectivo o Transferencia.",
    );
    expect(getFieldError({ amount: 1_000, method: "CHECK" }, "method")).toBe(
      "Elige cómo paga el cliente.",
    );
  });
});
