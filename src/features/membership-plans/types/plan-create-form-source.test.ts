import { describe, expect, it } from "vitest";

import source from "./plan-create-form.ts?raw";

// Raw zero-width / bidi characters are invisible in review (Trojan Source).
const HIDDEN_CHARACTERS = /[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/u;

describe("plan-create-form source", () => {
  it("writes invisible characters as \\u escapes, never raw", () => {
    expect(source.length).toBeGreaterThan(0);
    expect(HIDDEN_CHARACTERS.test(source)).toBe(false);
  });
});
