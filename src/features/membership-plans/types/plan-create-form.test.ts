import { describe, expect, it } from "vitest";

import {
  findPlanByName,
  planCreateSchema,
  toCreatePlanRequest,
  type PlanCreateFormValues,
} from "./plan-create-form";

const validValues: PlanCreateFormValues = {
  name: "Mensual",
  price: 50000,
  durationValue: 1,
  durationUnit: "months",
};

/** First message the form would show for the given values. */
function firstError(values: Record<string, unknown>, field: string) {
  const result = planCreateSchema.safeParse({ ...validValues, ...values });
  if (result.success) {
    return undefined;
  }
  return result.error.issues.find((issue) => issue.path[0] === field)
    ?.message;
}

describe("planCreateSchema - name (mirrors the backend PlanNameSchema)", () => {
  it.each([
    ["", "El nombre del plan es obligatorio."],
    ["   ", "El nombre del plan es obligatorio."],
    ["ab", "El nombre del plan debe tener al menos 3 caracteres."],
    [" ab ", "El nombre del plan debe tener al menos 3 caracteres."],
    ["x".repeat(81), "El nombre del plan no puede superar los 80 caracteres."],
    [
      "Plan\u0007 VIP",
      "El nombre del plan contiene caracteres de control no permitidos.",
    ],
    [
      "Plan​ VIP",
      "El nombre del plan contiene caracteres invisibles no permitidos.",
    ],
    ["Plan <VIP>", "El nombre del plan contiene caracteres no permitidos."],
    ["Plan; drop", "El nombre del plan contiene caracteres no permitidos."],
    ["---", "El nombre del plan debe contener al menos una letra o un número."],
    [undefined, "El nombre del plan es obligatorio."],
  ])("rejects «%s» with «%s»", (name, message) => {
    expect(firstError({ name }, "name")).toBe(message);
  });

  it.each([
    "Mensual",
    "2 Weeks",
    "Plan 30 días",
    "Mensual (1 mes)",
    "Plan #1 + 10% & más, 4°_x/y-z.'",
    "x".repeat(80),
  ])("accepts «%s»", (name) => {
    expect(firstError({ name }, "name")).toBeUndefined();
  });

  it("collapses repeated spaces, trims and normalizes to NFC before sending", () => {
    const decomposed = "Plan  Diario   México ";
    const parsed = planCreateSchema.parse({ ...validValues, name: decomposed });

    expect(parsed.name).toBe("Plan Diario México");
  });
});

describe("planCreateSchema - price (whole COP, 3.000 to 1.500.000)", () => {
  it.each([
    [undefined, "Ingresa el precio."],
    [Number.NaN, "El precio debe ser un número entero en pesos, sin centavos."],
    [3000.5, "El precio debe ser un número entero en pesos, sin centavos."],
    [2999, "El precio mínimo es 3.000."],
    [0, "El precio mínimo es 3.000."],
    [1_500_001, "El precio máximo es 1.500.000."],
  ])("rejects %s with «%s»", (price, message) => {
    expect(firstError({ price }, "price")).toBe(message);
  });

  it.each([3000, 1_500_000])("accepts %s", (price) => {
    expect(firstError({ price }, "price")).toBeUndefined();
  });
});

describe("planCreateSchema - duration (days 1–365 or months 1–12)", () => {
  it.each([
    ["days", undefined, "Ingresa la duración."],
    ["days", Number.NaN, "La duración en días debe ser un número entero."],
    ["days", 0, "La duración en días debe ser al menos 1."],
    ["days", 366, "La duración en días no puede superar 365."],
    ["months", undefined, "Ingresa la duración."],
    ["months", Number.NaN, "La duración en meses debe ser un número entero."],
    ["months", 0, "La duración en meses debe ser al menos 1."],
    ["months", 13, "La duración en meses no puede superar 12."],
  ])("unit %s rejects %s with «%s»", (durationUnit, durationValue, message) => {
    expect(
      firstError({ durationUnit, durationValue }, "durationValue"),
    ).toBe(message);
  });

  it.each([
    ["days", 1],
    ["days", 365],
    ["months", 1],
    ["months", 12],
  ])("unit %s accepts %s", (durationUnit, durationValue) => {
    expect(
      firstError({ durationUnit, durationValue }, "durationValue"),
    ).toBeUndefined();
  });

  it("requires a known unit", () => {
    expect(firstError({ durationUnit: "weeks" }, "durationUnit")).toBe(
      "Elige si la duración es en días o en meses.",
    );
  });
});

describe("toCreatePlanRequest", () => {
  it("sends only durationMonths for a plan in months", () => {
    expect(toCreatePlanRequest(validValues)).toEqual({
      name: "Mensual",
      price: 50000,
      durationMonths: 1,
    });
  });

  it("sends only durationDays for a plan in days", () => {
    expect(
      toCreatePlanRequest({
        ...validValues,
        name: "Quincenal",
        durationValue: 15,
        durationUnit: "days",
      }),
    ).toEqual({ name: "Quincenal", price: 50000, durationDays: 15 });
  });
});

describe("findPlanByName", () => {
  const plans = [
    { id: "plan-1", name: "Mensual" },
    { id: "plan-2", name: "Plan  Anual" },
  ];

  it.each(["Mensual", "mensual", "  MENSUAL ", "plan anual"])(
    "finds an existing plan named «%s» ignoring case and spacing",
    (name) => {
      expect(findPlanByName(plans, name)).toBeDefined();
    },
  );

  it("returns undefined when no plan has that name", () => {
    expect(findPlanByName(plans, "Trimestral")).toBeUndefined();
  });
});
