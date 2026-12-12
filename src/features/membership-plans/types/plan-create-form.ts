import z from "zod";

import type { CreatePlanRequest, MembershipPlan } from "./membership-plan";

/*
 * Mirrors the backend `CreateMembershipPlanSchema` and `MembershipPlan.create`
 * (backend-fitium master): same limits, same allowlist, same Spanish wording.
 * The user can only send what the server will accept.
 */

const MIN_NAME_LENGTH = 3;
const MAX_NAME_LENGTH = 80;
export const MIN_PLAN_PRICE = 3_000;
export const MAX_PLAN_PRICE = 1_500_000;

export const PLAN_DURATION_LIMITS = {
  days: { min: 1, max: 365, label: "días" },
  months: { min: 1, max: 12, label: "meses" },
} as const;

export type PlanDurationUnit = keyof typeof PLAN_DURATION_LIMITS;

// Intentional: rejecting control characters is the point of this pattern.
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS_PATTERN = /[\u0000-\u001F\u007F]/;
const INVISIBLE_CHARS_PATTERN =
  /[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/;
const PLAN_NAME_PATTERN = /^[\p{L}\p{N} .,'()/#%+&°_-]+$/u;
const HAS_LETTER_OR_DIGIT_PATTERN = /[\p{L}\p{N}]/u;

const NAME_REQUIRED_MESSAGE = "El nombre del plan es obligatorio.";
const PRICE_INVALID_MESSAGE =
  "El precio debe ser un número entero en pesos, sin centavos.";

/** NFC + single spaces + trimmed, as the backend stores the name. */
export function normalizePlanName(name: string): string {
  return name.normalize("NFC").replace(/\s+/g, " ").trim();
}

/** Plan name exactly as the backend `PlanNameSchema` accepts it (create and edit). */
export const planNameSchema = z
  .string(NAME_REQUIRED_MESSAGE)
  .transform(normalizePlanName)
  .pipe(
    z
      .string()
      .refine((name) => name.length > 0, {
        message: NAME_REQUIRED_MESSAGE,
        abort: true,
      })
      // Code points (like the backend entity) for the minimum, UTF-16 units
      // (like the backend HTTP schema) for the maximum: the stricter of both.
      .refine((name) => [...name].length >= MIN_NAME_LENGTH, {
        message: `El nombre del plan debe tener al menos ${MIN_NAME_LENGTH} caracteres.`,
        abort: true,
      })
      .refine((name) => name.length <= MAX_NAME_LENGTH, {
        message: `El nombre del plan no puede superar los ${MAX_NAME_LENGTH} caracteres.`,
        abort: true,
      })
      .refine((name) => !CONTROL_CHARS_PATTERN.test(name), {
        message:
          "El nombre del plan contiene caracteres de control no permitidos.",
        abort: true,
      })
      .refine((name) => !INVISIBLE_CHARS_PATTERN.test(name), {
        message:
          "El nombre del plan contiene caracteres invisibles no permitidos.",
        abort: true,
      })
      .refine((name) => PLAN_NAME_PATTERN.test(name), {
        message: "El nombre del plan contiene caracteres no permitidos.",
        abort: true,
      })
      .refine((name) => HAS_LETTER_OR_DIGIT_PATTERN.test(name), {
        message:
          "El nombre del plan debe contener al menos una letra o un número.",
        abort: true,
      }),
  );

// NumericInput yields undefined when empty and NaN when the text is not an
// unambiguous whole number.
/** Whole COP price as the backend `PlanPriceSchema` accepts it (create and edit). */
export const planPriceSchema = z
  .number({
    error: (issue) =>
      issue.input === undefined || issue.input === null
        ? "Ingresa el precio."
        : PRICE_INVALID_MESSAGE,
  })
  .int(PRICE_INVALID_MESSAGE)
  .min(MIN_PLAN_PRICE, "El precio mínimo es 3.000.")
  .max(MAX_PLAN_PRICE, "El precio máximo es 1.500.000.");

function getDurationError(
  value: number | undefined,
  unit: PlanDurationUnit,
): string | null {
  const { min, max, label } = PLAN_DURATION_LIMITS[unit];

  if (value === undefined) {
    return "Ingresa la duración.";
  }
  if (!Number.isInteger(value)) {
    return `La duración en ${label} debe ser un número entero.`;
  }
  if (value < min) {
    return `La duración en ${label} debe ser al menos ${min}.`;
  }
  if (value > max) {
    return `La duración en ${label} no puede superar ${max}.`;
  }
  return null;
}

// The duration message depends on the unit, so both live in one sub-object:
// its check runs even when other fields (name, price) are invalid.
const durationSchema = z
  .object({
    value: z.union([z.number(), z.nan()]).optional(),
    unit: z.enum(
      ["days", "months"],
      "Elige si la duración es en días o en meses.",
    ),
  })
  .superRefine(({ value, unit }, context) => {
    const message = getDurationError(value, unit);
    if (message) {
      context.addIssue({ code: "custom", path: ["value"], message });
    }
  })
  .transform(({ value, unit }) => ({ value: value as number, unit }));

export const planCreateSchema = z.object({
  name: planNameSchema,
  price: planPriceSchema,
  duration: durationSchema,
});

/** What the inputs hold (empty or unparsable numbers included). */
export type PlanCreateFormInput = z.input<typeof planCreateSchema>;
/** Validated values, ready to send. */
export type PlanCreateFormValues = z.output<typeof planCreateSchema>;

// Price and duration start empty: there is no "0" to delete before typing.
export const EMPTY_PLAN_CREATE_VALUES: Partial<PlanCreateFormInput> = {
  name: "",
  price: undefined,
  duration: { value: undefined, unit: "months" },
};

/** Exactly one duration, as the backend requires (days XOR months). */
export function toCreatePlanRequest({
  name,
  price,
  duration,
}: PlanCreateFormValues): CreatePlanRequest {
  return duration.unit === "days"
    ? { name, price, durationDays: duration.value }
    : { name, price, durationMonths: duration.value };
}

/** Name as two plans are compared: ignoring case and spacing. */
export function toComparableName(name: string) {
  return normalizePlanName(name).toLocaleLowerCase("es");
}

/** A plan with the same name ignoring case and spacing, if any. */
export function findPlanByName<TPlan extends Pick<MembershipPlan, "name">>(
  plans: readonly TPlan[],
  name: string,
): TPlan | undefined {
  const wanted = toComparableName(name);
  return plans.find((plan) => toComparableName(plan.name) === wanted);
}
