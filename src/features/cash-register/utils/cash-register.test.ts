import { describe, expect, it } from "vitest";

import { parseCashRegisterDate } from "@/features/cash-register/utils/cash-register";
import { parseApiDate } from "@/shared/utils/date";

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
  });
});
