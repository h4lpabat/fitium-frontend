import { describe, expect, it } from "vitest";

import { getSaleListFilterSummary } from "./sale-list-filter-summary";

const cashRegisters = [
  {
    id: "register-1",
    registerNumber: 20,
    initialAmount: 0,
    openedAt: "2026-12-27T13:00:00.000Z",
  },
];
const users = [
  { id: "all", name: "Todos" },
  { id: "user-1", name: "Laura" },
];

describe("getSaleListFilterSummary", () => {
  it("says only the day when nothing else is filtered", () => {
    expect(
      getSaleListFilterSummary(
        { day: "2026-12-27", cashRegisterId: "all", userId: "all", status: "all" },
        { cashRegisters, users },
      ),
    ).toBe("27 dic 2026");
  });

  it("adds the cash register, the user and the status", () => {
    expect(
      getSaleListFilterSummary(
        {
          day: "2026-12-27",
          cashRegisterId: "register-1",
          userId: "user-1",
          status: "PAID",
        },
        { cashRegisters, users },
      ),
    ).toBe("27 dic 2026 · Caja C-0020 · Laura · Pagadas");
  });

  it("does not hide a filter whose name is unknown", () => {
    expect(
      getSaleListFilterSummary(
        { day: "2026-12-27", cashRegisterId: "gone", userId: "user-9abcdef", status: "all" },
        { cashRegisters: [], users: [] },
      ),
    ).toBe("27 dic 2026 · Caja seleccionada · Usuario USER-9AB");
  });
});
