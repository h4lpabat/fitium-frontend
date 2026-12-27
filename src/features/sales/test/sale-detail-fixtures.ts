/**
 * Test fixtures: `GET /sales/:id` payloads as the backend sends them
 * (`SaleDetailOutput` on backend master: header + items + payments +
 * memberships, with every field of each child).
 */
export function buildSaleDetailPayload(
  overrides: Record<string, unknown> = {},
) {
  return {
    id: "sale-1",
    cashRegisterId: "cash-1",
    userId: "user-1",
    customerId: "customer-1",
    paymentType: "INSTALLMENTS",
    status: "PENDING",
    total: 130_000,
    pendingBalance: 50_000,
    createdAt: "2026-12-01T15:00:00.000Z",
    cancelledAt: null,
    cancelledById: null,
    cancellationReason: null,
    saleNumber: 45,
    cashRegisterNumber: 12,
    userName: "Ana Pérez",
    cancelledByName: null,
    items: [
      {
        id: "item-1",
        saleId: "sale-1",
        productId: "product-1",
        planId: null,
        description: "Proteína",
        quantity: 2,
        unitPrice: 25_000,
        subtotal: 50_000,
        createdAt: "2026-12-01T15:00:00.000Z",
      },
      {
        id: "item-2",
        saleId: "sale-1",
        productId: null,
        planId: "plan-1",
        description: "Plan mensual",
        quantity: 1,
        unitPrice: 80_000,
        subtotal: 80_000,
        createdAt: "2026-12-01T15:00:00.000Z",
      },
    ],
    payments: [
      {
        id: "payment-1",
        saleId: "sale-1",
        cashRegisterId: "cash-1",
        userId: "user-1",
        amount: 50_000,
        method: "CASH",
        createdAt: "2026-12-01T15:00:00.000Z",
      },
      {
        id: "payment-2",
        saleId: "sale-1",
        cashRegisterId: "cash-1",
        userId: "user-1",
        amount: 30_000,
        method: "CARD",
        createdAt: "2026-12-02T16:00:00.000Z",
      },
    ],
    memberships: [
      {
        id: "membership-1",
        customerId: "customer-1",
        planId: "plan-1",
        saleId: "sale-1",
        startDate: "2026-12-01",
        endDate: "2027-01-01",
        status: "ACTIVE",
        isCurrent: true,
        createdAt: "2026-12-01T15:00:00.000Z",
      },
    ],
    ...overrides,
  };
}

export function buildCancelledSaleDetailPayload(
  overrides: Record<string, unknown> = {},
) {
  return buildSaleDetailPayload({
    status: "CANCELLED",
    cancelledAt: "2026-12-03T14:30:00.000Z",
    cancelledById: "user-1",
    cancelledByName: "Ana Pérez",
    cancellationReason: "Cliente pidió la devolución",
    ...overrides,
  });
}
