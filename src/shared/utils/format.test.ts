import { describe, expect, it } from "vitest";

import { formatShortDate } from "@/shared/utils/format";

describe("formatShortDate", () => {
  it("uses an abbreviated month so the date fits narrow date-picker triggers", () => {
    expect(formatShortDate(new Date(2026, 11, 13))).toMatch(/^13 dic\.? 2026$/);
  });

  it("keeps two-digit days like the long format", () => {
    expect(formatShortDate(new Date(2026, 2, 3))).toMatch(/^03 mar\.? 2026$/);
  });
});
