import { describe, expect, it } from "vitest";

import { changePasswordFormSchema } from "./change-password-form";

function firstIssue(values: Record<string, unknown>) {
  const parseResult = changePasswordFormSchema.safeParse(values);
  if (parseResult.success) return null;
  const [issue] = parseResult.error.issues;
  return { path: issue.path.join("."), message: issue.message };
}

describe("changePasswordFormSchema", () => {
  it("accepts a valid current, new and matching confirmation", () => {
    expect(
      changePasswordFormSchema.safeParse({
        currentPassword: "abcdefgh",
        newPassword: "nueva1234",
        confirmPassword: "nueva1234",
      }).success,
    ).toBe(true);
  });

  it("requires at least 8 characters in the current password", () => {
    expect(
      firstIssue({
        currentPassword: "corta",
        newPassword: "nueva1234",
        confirmPassword: "nueva1234",
      }),
    ).toEqual({
      path: "currentPassword",
      message: "La contraseña actual debe tener al menos 8 caracteres.",
    });
  });

  it("rejects a new password equal to the current one", () => {
    expect(
      firstIssue({
        currentPassword: "abcdefgh",
        newPassword: "abcdefgh",
        confirmPassword: "abcdefgh",
      }),
    ).toEqual({
      path: "newPassword",
      message: "La nueva contraseña no puede ser igual a la actual",
    });
  });

  it("rejects a confirmation that does not match", () => {
    expect(
      firstIssue({
        currentPassword: "abcdefgh",
        newPassword: "nueva1234",
        confirmPassword: "otra12345",
      }),
    ).toEqual({
      path: "confirmPassword",
      message: "Las contraseñas nuevas no coinciden",
    });
  });
});
