import { describe, expect, it } from "vitest";

import type {
  InventoryMovementRow,
  InventoryMovementSummary,
} from "@/features/inventory/types/inventory.type";

import {
  getInventoryMovementFilterSignature,
  summarizeInventoryMovementTotals,
  toInventoryMovementRows,
} from "./inventory-movement-list";

const inboundMovement: InventoryMovementSummary = {
  id: "mov-1",
  productId: "prod-1",
  quantity: 5,
  type: "IN",
  createdAt: "2026-03-12T10:00:00.000Z",
};

const saleMovement: InventoryMovementSummary = {
  id: "mov-2",
  productId: "prod-missing",
  quantity: -2,
  type: "SALE",
  createdAt: "2026-03-13T10:00:00.000Z",
};

describe("toInventoryMovementRows", () => {
  it("adds the product name and falls back when the product is unknown", () => {
    const productsById = new Map([["prod-1", { name: "Proteína whey" }]]);

    expect(
      toInventoryMovementRows([inboundMovement, saleMovement], productsById),
    ).toEqual([
      { ...inboundMovement, productName: "Proteína whey" },
      { ...saleMovement, productName: "Producto no disponible" },
    ]);
  });

  it("returns an empty list when there are no movements yet", () => {
    expect(toInventoryMovementRows(undefined, new Map())).toEqual([]);
  });
});

describe("summarizeInventoryMovementTotals", () => {
  it("adds positive quantities as inbound and negative ones as outbound", () => {
    const rows: InventoryMovementRow[] = [
      { ...inboundMovement, productName: "A" },
      { ...saleMovement, productName: "B" },
      { ...saleMovement, id: "mov-3", quantity: -3, productName: "B" },
      { ...inboundMovement, id: "mov-4", quantity: 0, productName: "A" },
    ];

    expect(summarizeInventoryMovementTotals(rows)).toEqual({
      inbound: 5,
      outbound: 5,
    });
  });

  it("returns zero totals for no rows", () => {
    expect(summarizeInventoryMovementTotals([])).toEqual({
      inbound: 0,
      outbound: 0,
    });
  });
});

describe("getInventoryMovementFilterSignature", () => {
  it("joins every filter in a fixed order, leaving empty slots for missing ones", () => {
    expect(getInventoryMovementFilterSignature({})).toBe("||");
    expect(
      getInventoryMovementFilterSignature({
        productId: "prod-1",
        startDate: "2026-03-01",
        endDate: "2026-03-31",
      }),
    ).toBe("prod-1|2026-03-01|2026-03-31");
    expect(getInventoryMovementFilterSignature({ endDate: "2026-03-31" })).toBe(
      "||2026-03-31",
    );
  });
});
