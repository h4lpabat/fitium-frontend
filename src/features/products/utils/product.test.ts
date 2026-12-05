import { describe, expect, it } from "vitest";

import { formatUnits } from "@/features/products/utils/product";

describe("formatUnits", () => {
  it.each([
    [0, "0 unidades"],
    [1, "1 unidad"],
    [2, "2 unidades"],
    [150, "150 unidades"],
  ])("%d → %s", (value, expected) => {
    expect(formatUnits(value)).toBe(expected);
  });
});
