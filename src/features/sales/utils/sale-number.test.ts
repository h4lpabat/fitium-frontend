import { describe, expect, it } from "vitest";

import { formatSaleNumber, parseSaleNumber } from "./sale-number";

describe("formatSaleNumber", () => {
  it("pads to six digits and keeps longer numbers whole", () => {
    expect(formatSaleNumber(45)).toBe("V-000045");
    expect(formatSaleNumber(1_234_567)).toBe("V-1234567");
  });
});

describe("parseSaleNumber", () => {
  it("reads the number however it is written", () => {
    for (const text of ["45", "000045", "V-000045", "v-45", "V45", " v 45 "]) {
      expect(parseSaleNumber(text)).toBe(45);
    }
  });

  it("rejects anything that is not a sale number", () => {
    for (const text of ["", "0", "V-", "-45", "4.5", "45a", "P-0045", "2147483648"]) {
      expect(parseSaleNumber(text)).toBeNull();
    }
  });
});
