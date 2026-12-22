import { describe, expect, it } from "vitest";

import {
  forgotPasswordFormSchema,
  isWellFormedResetToken,
  resetPasswordFormSchema,
} from "./password-reset-forms";

function firstIssue(newPassword: string, confirmPassword = newPassword) {
  const parseResult = resetPasswordFormSchema.safeParse({
    newPassword,
    confirmPassword,
  });
  if (parseResult.success) return null;
  return parseResult.error.issues[0].message;
}

describe("forgotPasswordFormSchema", () => {
  it("accepts an email and trims it", () => {
    expect(
      forgotPasswordFormSchema.parse({ email: " ana@fitium.app " }),
    ).toEqual({ email: "ana@fitium.app" });
  });

  it("rejects an invalid email", () => {
    expect(forgotPasswordFormSchema.safeParse({ email: "ana" }).success).toBe(
      false,
    );
  });
});

describe("resetPasswordFormSchema", () => {
  it("accepts a strong password with a matching confirmation", () => {
    expect(firstIssue("Nueva123!")).toBeNull();
    expect(firstIssue(`Aa1!${"a".repeat(124)}`)).toBeNull();
  });

  it.each([
    ["Ab1!xyz", "La contraseña debe tener al menos 8 caracteres."],
    [`Aa1!${"a".repeat(125)}`, "La contraseña no puede superar los 128 caracteres."],
    ["nueva123!", "La contraseña debe incluir al menos una letra mayúscula."],
    ["NUEVA123!", "La contraseña debe incluir al menos una letra minúscula."],
    ["NuevaClave!", "La contraseña debe incluir al menos un número."],
    ["Nueva1234", "La contraseña debe incluir al menos un símbolo (ej. @, #, $)."],
    ["Nueva 123!", "La contraseña no puede contener espacios."],
  ])("rejects %s", (password, message) => {
    expect(firstIssue(password)).toBe(message);
  });

  it("rejects a confirmation that does not match", () => {
    expect(firstIssue("Nueva123!", "Otra1234!")).toBe(
      "Las contraseñas no coinciden",
    );
  });
});

describe("isWellFormedResetToken", () => {
  const token = "aB3_-".repeat(9).slice(0, 43);

  it("accepts 43 base64url characters", () => {
    expect(isWellFormedResetToken(token)).toBe(true);
  });

  it.each([null, "", token.slice(1), `${token}a`, ` ${token.slice(1)}`, `${token.slice(1)}=`])(
    "rejects %j",
    (value) => {
      expect(isWellFormedResetToken(value)).toBe(false);
    },
  );
});
