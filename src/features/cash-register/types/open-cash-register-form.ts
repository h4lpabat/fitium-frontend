import { z } from "zod";

import { formatCurrency } from "@/shared/utils/format";

export const MIN_OPENING_AMOUNT_COP = 1_000;

export const openCashRegisterSchema = z.object({
  initialAmount: z
    .number({
      error: (issue) =>
        issue.input === undefined || issue.input === null
          ? "Ingresa el monto inicial."
          : "Escribe un monto inicial válido en pesos enteros, sin centavos.",
    })
    .int("El monto debe ser un número entero, sin centavos.")
    .positive("El monto inicial debe ser mayor que cero.")
    .min(
      MIN_OPENING_AMOUNT_COP,
      `El monto mínimo para abrir caja es ${formatCurrency(MIN_OPENING_AMOUNT_COP)}.`,
    ),
});

export type OpenCashRegisterFormValues = z.infer<typeof openCashRegisterSchema>;
