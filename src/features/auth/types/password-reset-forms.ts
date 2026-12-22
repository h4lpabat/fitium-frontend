import z from "zod";

import { loginSchema } from "@/features/auth/types/login-form";

// Same rules as the backend's StrongPasswordSchema.
const newPasswordSchema = z
  .string("La nueva contraseña es obligatoria.")
  .min(8, "La contraseña debe tener al menos 8 caracteres.")
  .max(128, "La contraseña no puede superar los 128 caracteres.")
  .regex(/[A-Z]/, "La contraseña debe incluir al menos una letra mayúscula.")
  .regex(/[a-z]/, "La contraseña debe incluir al menos una letra minúscula.")
  .regex(/\d/, "La contraseña debe incluir al menos un número.")
  .regex(
    /[!@#$%^&*(),.?":{}|<>\-_=+[\]\\/`~;']/,
    "La contraseña debe incluir al menos un símbolo (ej. @, #, $).",
  )
  .regex(/^\S+$/, "La contraseña no puede contener espacios.");

const forgotPasswordFormSchema = loginSchema.pick({ email: true });

const resetPasswordFormSchema = z
  .object({
    newPassword: newPasswordSchema,
    confirmPassword: z
      .string("Confirma la nueva contraseña.")
      .min(1, "Confirma la nueva contraseña."),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  });

/** 32 random bytes in base64url, as issued by the backend. */
const RESET_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

function isWellFormedResetToken(token: string | null): token is string {
  return token !== null && RESET_TOKEN_PATTERN.test(token);
}

type ForgotPasswordFormValues = z.infer<typeof forgotPasswordFormSchema>;
type ResetPasswordFormValues = z.infer<typeof resetPasswordFormSchema>;

export {
  forgotPasswordFormSchema,
  isWellFormedResetToken,
  resetPasswordFormSchema,
  type ForgotPasswordFormValues,
  type ResetPasswordFormValues,
};
