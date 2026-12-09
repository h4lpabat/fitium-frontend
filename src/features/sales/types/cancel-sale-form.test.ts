import { describe, expect, it } from "vitest";

import {
  CANCEL_SALE_REASON_MAX_LENGTH,
  CANCEL_SALE_REASON_MIN_LENGTH,
  cancelSaleFormSchema,
  normalizeCancelSaleReason,
} from "./cancel-sale-form";

function getReasonError(reason: string): string | undefined {
  const parsed = cancelSaleFormSchema.safeParse({ reason });

  return parsed.success ? undefined : parsed.error.issues[0]?.message;
}

describe("cancel sale reason rules (backend Sale.cancel)", () => {
  it("uses the backend limits: 3 to 255 characters", () => {
    expect(CANCEL_SALE_REASON_MIN_LENGTH).toBe(3);
    expect(CANCEL_SALE_REASON_MAX_LENGTH).toBe(255);
  });

  it("requires a reason", () => {
    expect(getReasonError("   ")).toBe("Escribe el motivo de la anulación.");
  });

  it("asks for at least 3 characters after trimming spaces", () => {
    expect(getReasonError("  ab  ")).toBe(
      "El motivo debe tener al menos 3 caracteres.",
    );
    expect(getReasonError("abc")).toBeUndefined();
  });

  it("allows at most 255 characters, counting emoji as one", () => {
    expect(getReasonError("a".repeat(255))).toBeUndefined();
    expect(getReasonError("😀".repeat(255))).toBeUndefined();
    expect(getReasonError("a".repeat(256))).toBe(
      "El motivo no puede superar los 255 caracteres.",
    );
  });

  it("accepts line breaks and tabs: they are sent as single spaces", () => {
    expect(getReasonError("Cliente\n\tpidió devolución")).toBeUndefined();
    expect(normalizeCancelSaleReason("  Cliente\n\n\tpidió   devolución ")).toBe(
      "Cliente pidió devolución",
    );
  });

  it("rejects control and invisible characters the backend refuses", () => {
    const notAllowedMessage =
      "El motivo tiene caracteres no permitidos. Escríbelo de nuevo sin copiar y pegar.";

    expect(getReasonError("Venta\u0007 duplicada")).toBe(notAllowedMessage);
    expect(getReasonError("Venta\u200B duplicada")).toBe(notAllowedMessage);
    expect(getReasonError("Venta\u202E duplicada")).toBe(notAllowedMessage);
  });

  it("rejects every invisible character of backend Sale.INVISIBLE_CHARS, one by one", () => {
    const notAllowedMessage =
      "El motivo tiene caracteres no permitidos. Escríbelo de nuevo sin copiar y pegar.";
    const invisibleCodePoints = [
      ...Array.from({ length: 5 }, (_, i) => 0x200b + i),
      ...Array.from({ length: 5 }, (_, i) => 0x202a + i),
      ...Array.from({ length: 4 }, (_, i) => 0x2066 + i),
      0xfeff,
    ];

    for (const codePoint of invisibleCodePoints) {
      const reason = `Venta ${String.fromCodePoint(codePoint)}duplicada`;
      expect(
        getReasonError(reason),
        `U+${codePoint.toString(16).toUpperCase()}`,
      ).toBe(notAllowedMessage);
    }
  });

  it("accepts the neighbours of the invisible ranges", () => {
    for (const codePoint of [0x200a, 0x2010, 0x2029, 0x202f, 0x2065, 0x206a]) {
      expect(
        getReasonError(`Venta ${String.fromCodePoint(codePoint)}duplicada`),
        `U+${codePoint.toString(16).toUpperCase()}`,
      ).toBeUndefined();
    }
  });

  it("keeps the pattern source free of literal invisible characters", async () => {
    const { default: sourceCode } = await import("./cancel-sale-form.ts?raw");

    expect(sourceCode).not.toMatch(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/);
  });
});
