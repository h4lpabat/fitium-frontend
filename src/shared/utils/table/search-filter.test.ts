import { describe, expect, it } from "vitest";

import { formatCurrency, formatDate, formatTime } from "@/shared/utils/format";
import {
  createGlobalFilterFn,
  matchesSearch,
  toSearchDateText,
} from "@/shared/utils/table/search-filter";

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

  it("encuentra importes con el espacio real de formatCurrency (M1)", () => {
    const text = `Apertura ${formatCurrency(12000)} cerrada`;

    expect(text).toMatch(/\$\s12\.000/);
    expect(matchesSearch(text, "12000")).toBe(true);
    expect(matchesSearch(text, "$12.000")).toBe(true);
    expect(matchesSearch(text, "$12000")).toBe(true);
    expect(matchesSearch(text, "12.000")).toBe(true);
    expect(matchesSearch(text, formatCurrency(12000))).toBe(true);
    expect(matchesSearch(text, "$ 12.000")).toBe(true);
  });

  it("'000' no encuentra todos los importes con miles (M1)", () => {
    expect(matchesSearch(`Total ${formatCurrency(12000)}`, "000")).toBe(false);
    expect(matchesSearch(`Total ${formatCurrency(5000)}`, "000")).toBe(false);
    expect(matchesSearch(`Total ${formatCurrency(1500000)}`, "500")).toBe(false);
  });

  it("no mezcla importes distintos", () => {
    expect(matchesSearch(formatCurrency(12000), "13000")).toBe(false);
    expect(matchesSearch(formatCurrency(12000), "1200")).toBe(true); // prefijo
  });

  it("fechas cortas encuentran la fecha real de la app (M2)", () => {
    const date = new Date(2026, 10, 21, 10, 30);
    const text = [
      formatDate(date),
      formatTime(date),
      toSearchDateText(date),
    ].join(" ");

    expect(matchesSearch(text, "21/11")).toBe(true);
    expect(matchesSearch(text, "21/11/2026")).toBe(true);
    expect(matchesSearch(text, "11/2026")).toBe(true);
    expect(matchesSearch(text, "noviembre")).toBe(true);
    expect(matchesSearch(text, "22/11")).toBe(false);
  });

  it("toSearchDateText entrega dd/mm/aaaa con ceros", () => {
    expect(toSearchDateText(new Date(2026, 0, 5))).toBe("05/01/2026");
  });

  it("toSearchDateText con fecha inválida entrega cadena vacía", () => {
    expect(toSearchDateText(new Date("x"))).toBe("");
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
