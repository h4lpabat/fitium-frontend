import { z } from "zod";

/** Backend `Sale.cancel` limits, counted after normalizing spaces. */
export const CANCEL_SALE_REASON_MIN_LENGTH = 3;
export const CANCEL_SALE_REASON_MAX_LENGTH = 255;

/**
 * Backend `Sale.CONTROL_CHARS`. Checked after normalizing: line breaks and
 * tabs become spaces before sending, so only the other ones are refused.
 */
const CONTROL_CHARACTERS_PATTERN =
  // oxlint-disable-next-line no-control-regex -- matching control characters is the point: same rule as the backend.
  /[\u0000-\u001F\u007F]/;

/**
 * Backend `Sale.INVISIBLE_CHARS`. Checked on the raw text: U+FEFF counts as
 * whitespace in JS, so normalizing would hide it while the backend refuses it.
 */
const INVISIBLE_CHARACTERS_PATTERN = /[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/;

/**
 * Reason as it is sent: NFC, every run of whitespace (line breaks and tabs
 * included) as one space, trimmed. The backend rejects line breaks, so they
 * are turned into spaces here instead of failing.
 */
export function normalizeCancelSaleReason(reason: string): string {
  return reason.normalize("NFC").replace(/\s+/g, " ").trim();
}

export const cancelSaleFormSchema = z.object({
  reason: z.string().superRefine((reason, context) => {
    const normalizedReason = normalizeCancelSaleReason(reason);
    const characterCount = [...normalizedReason].length;

    if (characterCount === 0) {
      context.addIssue({
        code: "custom",
        message: "Escribe el motivo de la anulación.",
      });
    } else if (
      CONTROL_CHARACTERS_PATTERN.test(normalizedReason) ||
      INVISIBLE_CHARACTERS_PATTERN.test(reason)
    ) {
      context.addIssue({
        code: "custom",
        message:
          "El motivo tiene caracteres no permitidos. Escríbelo de nuevo sin copiar y pegar.",
      });
    } else if (characterCount < CANCEL_SALE_REASON_MIN_LENGTH) {
      context.addIssue({
        code: "custom",
        message: `El motivo debe tener al menos ${CANCEL_SALE_REASON_MIN_LENGTH} caracteres.`,
      });
    } else if (characterCount > CANCEL_SALE_REASON_MAX_LENGTH) {
      context.addIssue({
        code: "custom",
        message: `El motivo no puede superar los ${CANCEL_SALE_REASON_MAX_LENGTH} caracteres.`,
      });
    }
  }),
});

export type CancelSaleFormValues = z.infer<typeof cancelSaleFormSchema>;

export const EMPTY_CANCEL_SALE_FORM_VALUES: CancelSaleFormValues = {
  reason: "",
};
