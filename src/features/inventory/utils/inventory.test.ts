import { describe, expect, it } from "vitest";

import { parseInventoryMovementDate } from "@/features/inventory/utils/inventory";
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
    expect(parseInventoryMovementDate(value)).toEqual(parseApiDate(value));
  });
});
