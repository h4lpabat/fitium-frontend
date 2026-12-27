import { describe, expect, it } from "vitest";

import type {
  PaymentListItemOutput,
  SaleSummaryOutput,
} from "@/features/sales";
import type { CashRegisterSummary } from "@/features/cash-register/types/cash-register.type";
import {
  buildCashRegisterMovements,
  reconcileCashRegisterMovements,
} from "@/features/cash-register/utils/cash-register-movements";

function buildSale(
  overrides: Partial<SaleSummaryOutput> & Pick<SaleSummaryOutput, "id">,
): SaleSummaryOutput {
  return {
    cashRegisterId: "register-1",
    userId: "user-1",
    customerId: null,
    paymentType: "CASH",
    status: "PAID",
    total: 100_000,
    pendingBalance: 0,
    createdAt: "2026-11-21T15:00:00.000Z",
    cancelledAt: null,
    cancelledById: null,
    cancellationReason: null,
    saleNumber: 45,
    ...overrides,
  };
}

function buildPayment(
  overrides: Partial<PaymentListItemOutput> &
    Pick<PaymentListItemOutput, "id" | "saleId">,
): PaymentListItemOutput {
  return {
    cashRegisterId: "register-1",
    saleNumber: 45,
    userId: "user-1",
    amount: 50_000,
    method: "CASH",
    createdAt: "2026-11-21T15:00:00.000Z",
    ...overrides,
  };
}

function buildSummary(
  paymentsByMethod: CashRegisterSummary["paymentsByMethod"],
): CashRegisterSummary {
  return {
    id: "register-1",
    status: "OPEN",
    openedAt: "2026-11-21T13:00:00.000Z",
    closedAt: null,
    registerNumber: 12,
    initialAmount: 100_000,
    paymentsByMethod,
    expectedCashNow: 100_000 + paymentsByMethod.CASH,
    expectedAmount: null,
    countedAmount: null,
    difference: null,
    salesCount: 1,
    cancelledSalesCount: 0,
    pendingBalanceTotal: 0,
  };
}

const INSTALLMENTS_SALE = buildSale({
  id: "installments-sale",
  paymentType: "INSTALLMENTS",
  status: "PENDING",
  total: 200_000,
  pendingBalance: 120_000,
  createdAt: "2026-11-21T15:10:00.000Z",
});

describe("buildCashRegisterMovements", () => {
  it("builds one movement per payment, newest first, telling cash sale, initial payment and later payment apart", () => {
    const movements = buildCashRegisterMovements(
      [buildSale({ id: "cash-sale" }), INSTALLMENTS_SALE],
      [
        buildPayment({ id: "cash-payment", saleId: "cash-sale", amount: 100_000, createdAt: "2026-11-21T15:05:00.000Z" }),
        buildPayment({ id: "initial-payment", saleId: "installments-sale", amount: 30_000, createdAt: "2026-11-21T15:10:00.000Z" }),
        buildPayment({ id: "later-payment", saleId: "installments-sale", amount: 50_000, method: "CARD", createdAt: "2026-11-21T16:00:00.000Z" }),
      ],
    );

    expect(movements.map(({ id, kind, method }) => [id, kind, method])).toEqual([
      ["later-payment", "INSTALLMENT_PAYMENT", "CARD"],
      ["initial-payment", "INITIAL_PAYMENT", "CASH"],
      ["cash-payment", "CASH_SALE", "CASH"],
    ]);
    expect(movements.every((movement) => !movement.isExcludedFromTotals)).toBe(true);
  });

  it("keeps an installments sale without initial payment visible with amount 0", () => {
    const movements = buildCashRegisterMovements(
      [{ ...INSTALLMENTS_SALE, pendingBalance: 200_000 }],
      [],
    );

    expect(movements).toEqual([
      {
        id: "sale-installments-sale",
        kind: "NO_PAYMENT_SALE",
        saleId: "installments-sale",
        saleNumber: 45,
        occurredAt: "2026-11-21T15:10:00.000Z",
        amount: 0,
        method: null,
        isExcludedFromTotals: false,
      },
    ]);
  });

  it("does not call the first payment «initial» when it came after the sale", () => {
    const [movement] = buildCashRegisterMovements(
      [INSTALLMENTS_SALE],
      [buildPayment({ id: "later-payment", saleId: "installments-sale", createdAt: "2026-11-21T16:00:00.000Z" })],
    );

    expect(movement.kind).toBe("INSTALLMENT_PAYMENT");
  });

  it("marks every payment of a cancelled sale as excluded, like the backend summary", () => {
    const movements = buildCashRegisterMovements(
      [
        buildSale({ id: "cancelled-sale", status: "CANCELLED", cancelledAt: "2026-11-21T15:30:00.000Z" }),
        buildSale({ id: "valid-sale", createdAt: "2026-11-21T14:00:00.000Z" }),
      ],
      [
        buildPayment({ id: "cancelled-payment", saleId: "cancelled-sale", amount: 100_000 }),
        buildPayment({ id: "valid-payment", saleId: "valid-sale", amount: 100_000, createdAt: "2026-11-21T14:00:00.000Z" }),
      ],
    );

    expect(movements.map(({ id, isExcludedFromTotals }) => [id, isExcludedFromTotals])).toEqual([
      ["cancelled-payment", true],
      ["valid-payment", false],
    ]);
  });

  it("keeps a payment of a sale from an earlier shift as a counted «Abono»", () => {
    // Backend rule: a sale can only be cancelled while ITS register is open and
    // only one register is open at a time, so such a sale is never cancelled.
    const movements = buildCashRegisterMovements(
      [],
      [buildPayment({ id: "earlier-shift-payment", saleId: "earlier-sale" })],
    );

    expect(movements).toEqual([
      {
        id: "earlier-shift-payment",
        kind: "INSTALLMENT_PAYMENT",
        saleId: "earlier-sale",
        saleNumber: 45,
        occurredAt: "2026-11-21T15:00:00.000Z",
        amount: 50_000,
        method: "CASH",
        isExcludedFromTotals: false,
      },
    ]);
  });

  it("puts movements without a valid date last instead of throwing", () => {
    const movements = buildCashRegisterMovements(
      [{ ...INSTALLMENTS_SALE, createdAt: null }],
      [buildPayment({ id: "dated-payment", saleId: "other-sale" })],
    );

    expect(movements.map((movement) => movement.id)).toEqual([
      "dated-payment",
      "sale-installments-sale",
    ]);
  });
});

describe("reconcileCashRegisterMovements", () => {
  const movements = buildCashRegisterMovements(
    [buildSale({ id: "cash-sale" }), buildSale({ id: "cancelled-sale", status: "CANCELLED" })],
    [
      buildPayment({ id: "cash-payment", saleId: "cash-sale", amount: 100_000 }),
      buildPayment({ id: "card-payment", saleId: "cash-sale", amount: 20_000, method: "CARD" }),
      buildPayment({ id: "cancelled-payment", saleId: "cancelled-sale", amount: 70_000 }),
    ],
  );

  it("adds only counted movements per method and agrees with the backend summary", () => {
    const reconciliation = reconcileCashRegisterMovements(
      movements,
      buildSummary({ CASH: 100_000, CARD: 20_000, TRANSFER: 0 }),
    );

    expect(reconciliation).toEqual({
      movementsByMethod: { CASH: 100_000, CARD: 20_000, TRANSFER: 0 },
      isConsistent: true,
    });
  });

  it("flags the shift when the movements do not add up to the backend summary", () => {
    const reconciliation = reconcileCashRegisterMovements(
      movements,
      buildSummary({ CASH: 150_000, CARD: 20_000, TRANSFER: 0 }),
    );

    expect(reconciliation.isConsistent).toBe(false);
  });
});
