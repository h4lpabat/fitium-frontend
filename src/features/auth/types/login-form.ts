import z from "zod";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const loginSchema = z.object({
  email: z
    .string("Ingresa tu correo electrónico.")
    .trim()
    .max(50, "El correo electrónico no puede tener más de 50 caracteres.")
    .pipe(
      z.email({
        pattern: EMAIL_PATTERN,
        error: "Ingresa un correo electrónico válido.",
      }),
    ),
  password: z
    .string("El campo de contraseña es obligatorio.")
    .min(8, "La contraseña debe tener al menos 8 caracteres."),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
