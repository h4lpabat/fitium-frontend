import { MONTHLY_PLAN_ID, WATER_PRODUCT_ID } from "./sale-cart-fixtures";

export const CREATED_SALE_ID = "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c01";
export const OPEN_REGISTER_ID = "1f2e3d4c-5b6a-4978-8a1b-2c3d4e5f6a01";
export const CUSTOMER_ID = "c7a1c2a4-5b6d-4e8f-9a0b-1c2d3e4f5a01";

/**
 * Test fixture: answer of `POST /sales/cash` / `POST /sales/installments` as
 * backend master sends it (`CreateSaleOutput`: no `userId`, payments without
 * id, memberships with `isCurrent`).
 */
export function buildCreatedSalePayload(overrides: Record<string, unknown> = {}) {
  return {
    id: CREATED_SALE_ID,
    saleNumber: 45,
    cashRegisterId: OPEN_REGISTER_ID,
    customerId: CUSTOMER_ID,
    paymentType: "CASH",
    status: "PAID",
    total: 86_000,
    pendingBalance: 0,
    items: [
      {
        productId: WATER_PRODUCT_ID,
        planId: null,
        description: "Agua",
        quantity: 2,
        unitPrice: 3_000,
        subtotal: 6_000,
      },
      {
        productId: null,
        planId: MONTHLY_PLAN_ID,
        description: "Plan Mensual",
        quantity: 1,
        unitPrice: 80_000,
        subtotal: 80_000,
      },
    ],
    payments: [{ amount: 86_000, method: "CASH" }],
    memberships: [
      {
        id: "membership-1",
        customerId: CUSTOMER_ID,
        planId: MONTHLY_PLAN_ID,
        saleId: CREATED_SALE_ID,
        startDate: "2026-12-09",
        endDate: "2027-01-09",
        status: "ACTIVE",
        isCurrent: true,
        createdAt: "2026-12-09T15:00:00.000Z",
      },
    ],
    createdAt: "2026-12-09T15:00:00.000Z",
    ...overrides,
  };
}
