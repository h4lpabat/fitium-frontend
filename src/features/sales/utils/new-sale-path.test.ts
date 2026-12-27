import { describe, expect, it } from "vitest";

import { getChargeSalePath, getNewSalePath } from "./new-sale-path";

describe("new sale paths", () => {
  it("carries the customer in the address when there is one", () => {
    expect(getNewSalePath("cus 1")).toBe("/ventas/nueva?cliente=cus+1");
    expect(getChargeSalePath("cus-1")).toBe("/ventas/nueva/cobrar?cliente=cus-1");
  });

  it("is the plain screen without a customer", () => {
    expect(getNewSalePath()).toBe("/ventas/nueva");
    expect(getChargeSalePath(null)).toBe("/ventas/nueva/cobrar");
  });
});
