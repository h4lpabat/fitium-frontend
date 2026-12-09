import { describe, expect, it } from "vitest";

import {
  canSaleReceivePayment,
  getRegisterPaymentPath,
  getSalePaymentAvailability,
} from "./sale-payment";

const pendingInstallmentsSale = {
  paymentType: "INSTALLMENTS",
  status: "PENDING",
  pendingBalance: 50_000,
} as const;

const openRegister = {
  isChecking: false,
  hasCheckFailed: false,
  openRegisterId: "cash-9",
};

describe("canSaleReceivePayment (backend RegisterInstallmentPaymentUseCase)", () => {
  it("accepts a pending installments sale with balance", () => {
    expect(canSaleReceivePayment(pendingInstallmentsSale)).toBe(true);
  });

  it("refuses cash sales, cancelled or paid sales and sales without balance", () => {
    expect(
      canSaleReceivePayment({ ...pendingInstallmentsSale, paymentType: "CASH" }),
    ).toBe(false);
    expect(
      canSaleReceivePayment({ ...pendingInstallmentsSale, status: "CANCELLED" }),
    ).toBe(false);
    expect(
      canSaleReceivePayment({ ...pendingInstallmentsSale, status: "PAID" }),
    ).toBe(false);
    expect(
      canSaleReceivePayment({ ...pendingInstallmentsSale, pendingBalance: 0 }),
    ).toBe(false);
  });
});

describe("getSalePaymentAvailability", () => {
  it("is allowed with any open register, not only the sale's one", () => {
    expect(getSalePaymentAvailability(pendingInstallmentsSale, openRegister)).toBe(
      "allowed",
    );
  });

  it("explains why the sale itself does not accept payments, before asking for the register", () => {
    const unknownRegister = {
      isChecking: true,
      hasCheckFailed: false,
      openRegisterId: undefined,
    };

    expect(
      getSalePaymentAvailability(
        { ...pendingInstallmentsSale, paymentType: "CASH" },
        unknownRegister,
      ),
    ).toBe("not-installments");
    expect(
      getSalePaymentAvailability(
        { ...pendingInstallmentsSale, status: "CANCELLED" },
        unknownRegister,
      ),
    ).toBe("cancelled");
    expect(
      getSalePaymentAvailability(
        { ...pendingInstallmentsSale, status: "PAID", pendingBalance: 0 },
        unknownRegister,
      ),
    ).toBe("paid");
  });

  it("needs an open register", () => {
    expect(
      getSalePaymentAvailability(pendingInstallmentsSale, {
        ...openRegister,
        openRegisterId: null,
      }),
    ).toBe("no-open-register");
  });

  it("is checking while the register is unknown and check-failed when it could not be read", () => {
    expect(
      getSalePaymentAvailability(pendingInstallmentsSale, {
        isChecking: true,
        hasCheckFailed: false,
        openRegisterId: undefined,
      }),
    ).toBe("checking");
    expect(
      getSalePaymentAvailability(pendingInstallmentsSale, {
        isChecking: false,
        hasCheckFailed: true,
        openRegisterId: undefined,
      }),
    ).toBe("check-failed");
  });
});

describe("getRegisterPaymentPath", () => {
  it("encodes the sale id", () => {
    expect(getRegisterPaymentPath("sale-1")).toBe("/ventas/sale-1/abono");
    expect(getRegisterPaymentPath("a/b")).toBe("/ventas/a%2Fb/abono");
  });
});
