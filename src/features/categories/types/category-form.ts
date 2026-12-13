import z from "zod";

import { formatDisplayName } from "@/shared/utils/display-text";

export const categoryFormSchema = z.object({
  name: z
    .string("El nombre es obligatorio.")
    .trim()
    .min(1, "El nombre es obligatorio.")
    .min(3, "El nombre debe tener al menos 3 caracteres.")
    .max(50, "El nombre no puede tener más de 50 caracteres."),
});

export type CategoryFormValues = z.infer<typeof categoryFormSchema>;

export type CategoryFormMode = "create" | "edit";

/** Textos visibles del formulario y de sus avisos, por modo. */
export const CATEGORY_FORM_COPY = {
  create: {
    title: "Nueva categoría",
    description:
      "Añade una categoría para organizar los productos del inventario.",
    submitLabel: "Guardar categoría",
    errorTitle: "No pudimos crear la categoría",
    errorFallback: "Revisa los datos e inténtalo de nuevo.",
    successToast: (name: string) => ({
      title: "Categoría creada",
      description: `«${formatDisplayName(name)}» ya está disponible para clasificar productos.`,
    }),
  },
  edit: {
    title: "Editar categoría",
    description: "Cambia el nombre con el que se muestra esta categoría.",
    submitLabel: "Guardar cambios",
    errorTitle: "No pudimos editar la categoría",
    errorFallback: "Revisa el nombre e inténtalo de nuevo.",
    successToast: (name: string) => ({
      title: "Categoría actualizada",
      description: `El nombre se cambió a «${formatDisplayName(name)}».`,
    }),
  },
} satisfies Record<CategoryFormMode, unknown>;
