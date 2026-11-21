import { describe, expect, it } from "vitest";

import { createGlobalFilterFn, matchesSearch } from "@/lib/table/search-filter";

describe("matchesSearch", () => {
  it("una búsqueda vacía o de espacios coincide siempre", () => {
    expect(matchesSearch("camiseta activo", "")).toBe(true);
    expect(matchesSearch("camiseta activo", "   ")).toBe(true);
    expect(matchesSearch("camiseta activo", null)).toBe(true);
    expect(matchesSearch("camiseta activo", undefined)).toBe(true);
  });

  it("ignora mayúsculas y tildes en ambos lados", () => {
    expect(matchesSearch("Categoría Nutrición activa", "NUTRICION")).toBe(true);
    expect(matchesSearch("Categoria Nutricion", "nutrición")).toBe(true);
  });

  it("buscar 'activo' no devuelve 'inactivo'", () => {
    expect(matchesSearch("plan mensual inactivo", "activo")).toBe(false);
    expect(matchesSearch("plan mensual activo", "activo")).toBe(true);
    expect(matchesSearch("plan activo", "inactivo")).toBe(false);
    expect(matchesSearch("plan inactivo", "inactivo")).toBe(true);
  });

  it("coincide con prefijos de palabra mientras se escribe", () => {
    expect(matchesSearch("plan mensual inactivo", "inac")).toBe(true);
    expect(matchesSearch("plan mensual", "men")).toBe(true);
  });

  it("todas las palabras de la búsqueda deben aparecer", () => {
    expect(matchesSearch("plan mensual activo", "mensual activo")).toBe(true);
    expect(matchesSearch("plan mensual inactivo", "mensual activo")).toBe(false);
    expect(matchesSearch("plan mensual activo", "activo mensual")).toBe(true);
  });

  it("encuentra fechas, horas y montos formateados", () => {
    expect(matchesSearch("21/11/2026 10:30 $ 12.000", "21/11/2026")).toBe(true);
    expect(matchesSearch("21/11/2026 10:30 $ 12.000", "12.000")).toBe(true);
    expect(matchesSearch("21/11/2026 10:30 $ 12.000", "10:30")).toBe(true);
  });

  it("no coincide si la palabra no está", () => {
    expect(matchesSearch("camiseta roja", "azul")).toBe(false);
  });
});

describe("createGlobalFilterFn", () => {
  type Item = { name: string; status: boolean };
  const filter = createGlobalFilterFn<Item>(
    (item) => `${item.name} ${item.status ? "activo" : "inactivo"}`,
  );
  const run = (item: Item, value: unknown) =>
    (filter as unknown as (...args: unknown[]) => boolean)(
      { original: item },
      "any",
      value,
      () => {},
    );

  it("usa el extractor de texto de la fila", () => {
    expect(run({ name: "Mensual", status: false }, "activo")).toBe(false);
    expect(run({ name: "Mensual", status: true }, "activo")).toBe(true);
    expect(run({ name: "Mensual", status: true }, undefined)).toBe(true);
  });
});
