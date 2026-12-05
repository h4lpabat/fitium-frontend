import { describe, expect, it } from "vitest";

import { hasChanges } from "./has-changes";

describe("hasChanges", () => {
  it("es false con valores iguales", () => {
    expect(hasChanges({ name: "A", on: true }, { name: "A", on: true })).toBe(false);
  });

  it("es true si cambia un campo", () => {
    expect(hasChanges({ name: "A" }, { name: "B" })).toBe(true);
  });

  it("sin trim, los espacios cuentan como cambio", () => {
    expect(hasChanges({ name: "A" }, { name: "A " })).toBe(true);
  });

  it("con trim ignora espacios en los extremos de los textos", () => {
    expect(hasChanges({ name: "A" }, { name: "  A " }, { trim: true })).toBe(false);
    expect(hasChanges({ name: "A" }, { name: " B " }, { trim: true })).toBe(true);
  });

  it("con trim no toca valores que no son texto", () => {
    expect(hasChanges({ n: 1, d: null }, { n: 1, d: null }, { trim: true })).toBe(false);
    expect(hasChanges({ n: 1 }, { n: 2 }, { trim: true })).toBe(true);
  });

  it("detecta claves presentes solo en uno de los lados", () => {
    expect(
      hasChanges({ a: "x" } as Record<string, unknown>, { a: "x", b: "y" }),
    ).toBe(true);
  });
});
