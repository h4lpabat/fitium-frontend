import { AxiosError, AxiosHeaders } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { post } = vi.hoisted(() => ({
  post: vi.fn(),
}));

vi.mock("@/shared/api/http", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/api/http")>()),
  http: { post },
}));

import { OFFLINE_MESSAGE } from "@/shared/api/http";

import {
  REGISTER_PAYMENT_ERROR_MESSAGES,
  getRegisterPaymentErrorCode,
  getRegisterPaymentErrorMessage,
  registerPayment,
} from "./register-payment.api";
import { INCOMPLETE_REGISTER_PAYMENT_RESPONSE_MESSAGE } from "./register-payment-response";

function buildHttpError(status: number, code: string, message: string) {
  return new AxiosError(message, "ERR_BAD_REQUEST", undefined, null, {
    status,
    statusText: "",
    headers: {},
    config: { headers: new AxiosHeaders() },
    data: { success: false, statusCode: status, code, message },
  });
}

function buildRegisterPaymentPayload() {
  return {
    payment: {
      id: "payment-3",
      saleId: "sale-1",
      cashRegisterId: "cash-1",
      userId: "user-1",
      amount: 20_000,
      method: "TRANSFER",
      createdAt: "2026-12-08T15:00:00.000Z",
    },
    sale: {
      id: "sale-1",
      total: 130_000,
      pendingBalance: 30_000,
      status: "PENDING",
    },
  };
}

beforeEach(() => {
  post.mockReset();
});

describe("registerPayment", () => {
  it("posts sale, amount and method to POST /payments and validates the answer", async () => {
    post.mockResolvedValue({
      data: { success: true, data: buildRegisterPaymentPayload() },
    });

    const registeredPayment = await registerPayment(
      { saleId: "sale-1", amount: 20_000, method: "TRANSFER" },
      "payment-key-1",
    );

    // The attempt's key: a retry with it returns the payment already saved.
    expect(post).toHaveBeenCalledWith(
      "/payments",
      { saleId: "sale-1", amount: 20_000, method: "TRANSFER" },
      { headers: { "Idempotency-Key": "payment-key-1" } },
    );
    expect(registeredPayment.payment).toMatchObject({
      id: "payment-3",
      amount: 20_000,
      method: "TRANSFER",
    });
    expect(registeredPayment.sale).toEqual({
      id: "sale-1",
      total: 130_000,
      pendingBalance: 30_000,
      status: "PENDING",
    });
  });

  it("rejects a malformed answer with the incomplete-data message", async () => {
    post.mockResolvedValue({
      data: {
        success: true,
        data: { payment: { id: "payment-3" }, sale: { id: "sale-1" } },
      },
    });

    await expect(
      registerPayment({ saleId: "sale-1", amount: 20_000, method: "CASH" }, "payment-key-1"),
    ).rejects.toThrow(INCOMPLETE_REGISTER_PAYMENT_RESPONSE_MESSAGE);
  });

  it("rejects an unknown payment method in the answer", async () => {
    const payload = buildRegisterPaymentPayload();
    post.mockResolvedValue({
      data: {
        success: true,
        data: { ...payload, payment: { ...payload.payment, method: "CHECK" } },
      },
    });

    await expect(
      registerPayment({ saleId: "sale-1", amount: 20_000, method: "CASH" }, "payment-key-1"),
    ).rejects.toThrow(INCOMPLETE_REGISTER_PAYMENT_RESPONSE_MESSAGE);
  });
});

describe("getRegisterPaymentErrorCode", () => {
  it("reads the backend code of an HTTP error and is null otherwise", () => {
    expect(
      getRegisterPaymentErrorCode(
        buildHttpError(409, "PAYMENT_CASH_REGISTER_NOT_OPEN", "..."),
      ),
    ).toBe("PAYMENT_CASH_REGISTER_NOT_OPEN");
    expect(getRegisterPaymentErrorCode(new Error("boom"))).toBeNull();
  });
});

describe("getRegisterPaymentErrorMessage", () => {
  it.each([
    [409, "PAYMENT_CASH_REGISTER_NOT_OPEN"],
    [404, "PAYMENT_SALE_NOT_FOUND"],
    [409, "PAYMENT_SALE_NOT_INSTALLMENTS"],
    [409, "PAYMENT_SALE_CANCELLED"],
    [409, "PAYMENT_SALE_ALREADY_PAID"],
    [400, "PAYMENT_AMOUNT_EXCEEDS_BALANCE"],
  ] as const)("explains the %i %s error in plain Spanish", (status, code) => {
    const message = getRegisterPaymentErrorMessage(
      buildHttpError(status, code, "technical backend text"),
    );

    expect(message).toBe(REGISTER_PAYMENT_ERROR_MESSAGES[code]);
    expect(message).not.toBe("technical backend text");
  });

  it("explains a key already used for another payment", () => {
    expect(
      getRegisterPaymentErrorMessage(buildHttpError(409, "IDEMPOTENCY_KEY_REUSED", "technical")),
    ).toBe(
      "Este abono ya se usó para un pago distinto, así que no se registró nada nuevo. Revisa los pagos de la venta antes de volver a intentarlo.",
    );
  });

  it("says nothing was charged when there is no open register", () => {
    expect(REGISTER_PAYMENT_ERROR_MESSAGES.PAYMENT_CASH_REGISTER_NOT_OPEN).toBe(
      "No hay una caja abierta, así que el abono no se registró. Abre la caja e inténtalo de nuevo.",
    );
  });

  it("says the balance changed when the amount is over it", () => {
    expect(REGISTER_PAYMENT_ERROR_MESSAGES.PAYMENT_AMOUNT_EXCEEDS_BALANCE).toBe(
      "El monto supera el saldo pendiente actual de la venta (puede que alguien haya registrado otro abono). Revisa el saldo actualizado y escribe un monto menor.",
    );
  });

  it("keeps the backend message for any other error code", () => {
    expect(
      getRegisterPaymentErrorMessage(
        buildHttpError(403, "INACTIVE_ACCOUNT", "La cuenta está desactivada"),
      ),
    ).toBe("La cuenta está desactivada");
  });

  it("explains a lost connection without technical text", () => {
    expect(
      getRegisterPaymentErrorMessage(new AxiosError("Network Error", "ERR_NETWORK")),
    ).toBe(OFFLINE_MESSAGE);
  });
});
