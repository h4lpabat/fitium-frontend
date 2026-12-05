import z from "zod";

// TODO(migration): import from "@/features/categories" public exports once
// they exist (type-only: no runtime import, so mocks are unaffected).
import type { Category } from "@/api/category.api";

import { formatCurrency } from "@/shared/utils/format";

export const MIN_PRODUCT_PRICE = 100;

// NumericInput yields undefined when the field is empty and NaN when the text
// is not an unambiguous integer (decimals, ambiguous grouping or too large).
export function wholeNumber(emptyMessage: string, invalidMessage: string) {
  return z.number({
    error: (issue) =>
      issue.input === undefined || issue.input === null
        ? emptyMessage
        : invalidMessage,
  });
}

const priceNumber = () =>
  wholeNumber(
    "Ingresa el precio.",
    "Escribe un precio válido en pesos enteros, sin centavos.",
  );

export const stockNumber = () =>
  wholeNumber(
    "Ingresa el stock.",
    "Escribe el stock como una cantidad entera, sin decimales.",
  );

export const productFormSchema = z.object({
  categoryId: z.string().min(1, "Selecciona una categoría."),
  name: z
    .string("El nombre es obligatorio.")
    .trim()
    .min(3, "El nombre debe tener al menos 3 caracteres.")
    .max(120, "El nombre no puede tener más de 120 caracteres."),
  price: priceNumber()
    .int("El precio debe ser en pesos enteros, sin centavos.")
    .min(
      MIN_PRODUCT_PRICE,
      `El precio mínimo es ${formatCurrency(MIN_PRODUCT_PRICE)}.`,
    )
    .max(99_999_999, "El precio es demasiado alto."),
  stock: stockNumber()
    .int("El stock debe ser un número entero.")
    .min(1, "El stock debe ser mayor que cero.")
    .max(1_000_000, "El stock es demasiado alto."),
});

export type ProductFormValues = z.infer<typeof productFormSchema>;

// The price starts empty: there is no "0" to delete before typing.
export const defaultProductFormValues = {
  categoryId: "",
  name: "",
  price: undefined,
  stock: 1,
} satisfies Partial<Record<keyof ProductFormValues, unknown>>;

// Editing excludes stock: it only changes through inventory entries and
// adjustments, which leave a movement record.
export const productEditSchema = productFormSchema.omit({ stock: true });

export type ProductEditFormValues = z.infer<typeof productEditSchema>;

/** Categories request state as the product forms need it. */
export type CategoriesStatus = {
  /** First load in progress. */
  isLoading: boolean;
  /** The load failed and there are no cached categories. */
  isError: boolean;
  /** Reload in progress (the Retry button shows it is waiting). */
  isRetrying: boolean;
  onRetry: () => unknown;
};

/** Category offered by the product forms and the category filter. */
export type ProductCategoryOption = Category;
