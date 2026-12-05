import { describe, expect, it } from "vitest";

import { getInitials } from "./initials";

describe("getInitials", () => {
  it("returns a placeholder when there is no name", () => {
    expect(getInitials()).toBe("?");
    expect(getInitials("")).toBe("?");
  });

  it("returns a placeholder for a blank name", () => {
    expect(getInitials("   ")).toBe("?");
  });

  it("uses the first letter of the first two words, uppercased", () => {
    expect(getInitials("ana maría lópez")).toBe("AM");
  });

  it("uses a single letter for a single word", () => {
    expect(getInitials("  carlos ")).toBe("C");
  });

  it("collapses repeated whitespace between words", () => {
    expect(getInitials("Juan \t  Pérez")).toBe("JP");
  });
});
