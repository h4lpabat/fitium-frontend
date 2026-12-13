import z from "zod";

import { formatUnits } from "@/features/products/utils/product";

import { stockNumber, wholeNumber } from "./product-form";

export const inventoryAdjustmentFormSchema = z.object({
  quantity: stockNumber()
    .int("El stock debe ser un número entero.")
    .min(0, "El stock no puede ser negativo.")
    .max(1_000_000, "El stock es demasiado alto."),
});

export const inventoryEntryFormSchema = z.object({
  quantity: wholeNumber(
    "Ingresa la cantidad.",
    "Escribe la cantidad como un número entero, sin decimales.",
  )
    .int("La cantidad debe ser un número entero.")
    .min(1, "La cantidad debe ser mayor que cero.")
    .max(1_000_000, "La cantidad es demasiado alta."),
});

export type InventoryMovementFormValues = z.infer<
  typeof inventoryEntryFormSchema
>;

/** Visible copy of the inventory movement dialog, by mode. */
export const INVENTORY_MOVEMENT_COPY = {
  adjustment: {
    title: "Ajustar inventario",
    description:
      "Registra el stock físico real del producto como un movimiento de ajuste.",
    quantityLabel: "Nuevo stock",
    quantityHelp: (stock: number) =>
      `Stock actual: ${formatUnits(stock)}. Escribe el stock final del producto; puede ser 0.`,
    previewLabel: "El stock quedará en:",
    placeholder: "0",
    submitLabel: "Guardar ajuste",
    pendingLabel: "Guardando…",
    errorTitle: "No pudimos ajustar el inventario",
    errorFallback: "Revisa el stock e inténtalo de nuevo.",
    successToast: (productName: string, quantity: number) => ({
      title: "Inventario ajustado",
      description: `El stock de «${productName}» quedó en ${formatUnits(quantity)}.`,
    }),
  },
  entry: {
    title: "Registrar entrada",
    description:
      "Agrega unidades al inventario del producto como un movimiento de entrada.",
    quantityLabel: "Unidades a ingresar",
    quantityHelp: (stock: number) =>
      `Stock actual: ${formatUnits(stock)}. La entrada se sumará al stock disponible.`,
    previewLabel: "Se agregarán:",
    placeholder: "1",
    submitLabel: "Registrar entrada",
    pendingLabel: "Registrando…",
    errorTitle: "No pudimos registrar la entrada",
    errorFallback: "Revisa la cantidad e inténtalo de nuevo.",
    successToast: (productName: string, quantity: number) => ({
      title: "Entrada registrada",
      description: `${quantity === 1 ? "Se agregó" : "Se agregaron"} ${formatUnits(quantity)} a «${productName}».`,
    }),
  },
} as const;

export type InventoryMovementMode = keyof typeof INVENTORY_MOVEMENT_COPY;

export const INVENTORY_MOVEMENT_FORM_SCHEMAS = {
  adjustment: inventoryAdjustmentFormSchema,
  entry: inventoryEntryFormSchema,
} as const;
