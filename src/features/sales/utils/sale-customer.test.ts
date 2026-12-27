import { describe, expect, it } from "vitest";

import { getCustomerDisplayName, type Customer } from "@/features/customers";

import { getSaleCustomerDisplayName } from "./sale-customer";
import { buildSaleListRows } from "./sale-list";

const halfUppercaseCustomer: Customer = {
  id: "customer-1",
  firstName: "Juan",
  lastName: "PÉREZ",
  email: null,
  phone: null,
  status: true,
};

describe("getSaleCustomerDisplayName", () => {
  it("formats each name part like the customers screens", () => {
    expect(getSaleCustomerDisplayName(halfUppercaseCustomer)).toBe("Juan Pérez");
    expect(getSaleCustomerDisplayName(halfUppercaseCustomer)).toBe(
      getCustomerDisplayName(halfUppercaseCustomer),
    );
  });
});

describe("buildSaleListRows customer names", () => {
  it("keeps the raw name for sorting and adds the display name for the cell", () => {
    const [row] = buildSaleListRows(
      [
        {
          id: "sale-1",
          cashRegisterId: "cash-1",
          userId: "user-1",
          customerId: "customer-1",
          paymentType: "CASH",
          status: "PAID",
          total: 100_000,
          pendingBalance: 0,
          createdAt: "2026-12-07T15:00:00.000Z",
          cancelledAt: null,
          cancelledById: null,
          cancellationReason: null,
          saleNumber: 45,
        },
      ],
      new Map([[halfUppercaseCustomer.id, halfUppercaseCustomer]]),
    );

    expect(row.customerName).toBe("Juan PÉREZ");
    expect(row.customerDisplayName).toBe("Juan Pérez");
  });
});
