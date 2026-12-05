import z from "zod";

export const planEditSchema = z.object({
  name: z
    .string("El nombre es obligatorio.")
    .trim()
    .min(1, "El nombre es obligatorio.")
    .min(3, "El nombre debe tener al menos 3 caracteres.")
    .max(50, "El nombre no puede tener más de 50 caracteres."),

  price: z
    .number({
      error: (issue) =>
        issue.input === undefined || issue.input === null
          ? "Ingresa el precio."
          : "Escribe un precio válido en pesos enteros, sin centavos.",
    })
    .int("El precio debe ser un número entero, sin centavos.")
    .positive("El precio debe ser mayor que cero."),
});

export type PlanEditFormValues = z.infer<typeof planEditSchema>;

export const EMPTY_PLAN_EDIT_VALUES: Partial<PlanEditFormValues> = {
  name: "",
  price: undefined,
};
