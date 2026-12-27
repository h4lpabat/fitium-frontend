import { describe, expect, it } from "vitest";

import { formatCashRegisterNumber } from "./cash-register-number";

describe("formatCashRegisterNumber", () => {
  it("pads to four digits and keeps longer numbers whole", () => {
    expect(formatCashRegisterNumber(12)).toBe("C-0012");
    expect(formatCashRegisterNumber(12_345)).toBe("C-12345");
  });
});
