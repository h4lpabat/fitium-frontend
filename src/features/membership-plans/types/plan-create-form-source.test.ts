import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Raw zero-width / bidi characters are invisible in review (Trojan Source).
const HIDDEN_CHARACTERS = /[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/u;

describe("plan-create-form source", () => {
  it("writes invisible characters as \\u escapes, never raw", () => {
    // Vitest runs from the project root.
    const source = readFileSync(
      "src/features/membership-plans/types/plan-create-form.ts",
      "utf-8",
    );

    expect(HIDDEN_CHARACTERS.test(source)).toBe(false);
  });
});
