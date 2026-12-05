import { describe, expect, it } from "vitest";

import { getSafeRedirectPath } from "./get-safe-redirect-path";

describe("getSafeRedirectPath", () => {
  it.each(["/cajas", "/productos?page=2", "/cuenta#seguridad"])(
    "keeps the internal path %j",
    (next) => {
      expect(getSafeRedirectPath(next)).toBe(next);
    },
  );

  it.each([
    null,
    "",
    "cajas",
    "//evil.com",
    "/\\evil.com",
    "https://evil.com",
    "javascript:alert(1)",
    "/\tevil.com",
    "/foo\\bar",
    "/foo\u007fbar",
  ])("falls back to / for %j", (next) => {
    expect(getSafeRedirectPath(next)).toBe("/");
  });
});
