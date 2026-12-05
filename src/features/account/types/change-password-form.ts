import z from "zod";

const changePasswordFormSchema = z
  .object({
    currentPassword: z
      .string("La contraseña actual es obligatoria.")
      .min(8, "La contraseña actual debe tener al menos 8 caracteres."),
    newPassword: z
      .string("La nueva contraseña es obligatoria.")
      .min(8, "La nueva contraseña debe tener al menos 8 caracteres."),
    confirmPassword: z
      .string("Confirma la nueva contraseña.")
      .min(8, "La confirmación debe tener al menos 8 caracteres."),
  })
  .refine((values) => values.currentPassword !== values.newPassword, {
    message: "La nueva contraseña no puede ser igual a la actual",
    path: ["newPassword"],
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: "Las contraseñas nuevas no coinciden",
    path: ["confirmPassword"],
  });

type ChangePasswordFormValues = z.infer<typeof changePasswordFormSchema>;

export { changePasswordFormSchema, type ChangePasswordFormValues };
