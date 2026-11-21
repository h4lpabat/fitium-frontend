import { describe, expect, it } from "vitest";

import { parseCashRegisterDate } from "@/lib/cash-register";
import { parseApiDate } from "@/lib/date";
import { parseInventoryMovementDate } from "@/lib/inventory";

describe("parseApiDate", () => {
  it.each([undefined, null, "", "no-es-fecha", "2026-13-45"])(
    "devuelve null para %j",
    (value) => {
      expect(parseApiDate(value)).toBeNull();
    },
  );

  it("parsea ISO con zona horaria", () => {
    expect(parseApiDate("2026-11-21T15:30:00.000Z")?.toISOString()).toBe(
      "2026-11-21T15:30:00.000Z",
    );
  });
});

describe("las funciones existentes se comportan igual que parseApiDate", () => {
  const samples = [
    undefined,
    null,
    "",
    "x",
    "2026-11-21T15:30:00.000Z",
    "2026-11-21",
  ];
  it.each(samples)("%j", (value) => {
    expect(parseCashRegisterDate(value)).toEqual(parseApiDate(value));
    expect(parseInventoryMovementDate(value)).toEqual(parseApiDate(value));
  });
});
