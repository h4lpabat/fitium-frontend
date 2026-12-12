import z from "zod";

import { formatCurrency } from "@/shared/utils/format";

import type { CreateSaleRequest } from "../api/create-sale.api";
import {
  createSelectablePaymentMethodSchema,
  type SelectablePaymentMethod,
} from "./payment-method";
import type { SalePaymentType } from "./sale";
import type { SaleCreateLine } from "./sale-cart";

export type ChargeSaleFormValues = {
  paymentType: SalePaymentType;
  method: SelectablePaymentMethod;
  /** Chosen customer (`null`: sale without customer). */
  customerId: string | null;
  /** Initial payment of an installments sale (empty: none today). */
  initialPayment?: number;
};

export const EMPTY_CHARGE_SALE_FORM_VALUES: ChargeSaleFormValues = {
  paymentType: "CASH",
  method: "CASH",
  customerId: null,
  initialPayment: undefined,
};

type ChargeSaleFormSchemaOptions = {
  /** Total with the server's current prices (what the server will charge). */
  total: number;
  /** The cart has a plan: the membership needs a customer. */
  hasPlan: boolean;
};

/**
 * Rules of backend master: a plan needs a customer (`SALE_CUSTOMER_REQUIRED_FOR_PLAN`,
 * also in cash); an installments sale needs a customer and its initial
 * payment is optional but, when written, a whole number above zero and below
 * the total computed by the server (`SALE_INITIAL_PAYMENT_NOT_LESS_THAN_TOTAL`).
 */
export function createChargeSaleFormSchema({ total, hasPlan }: ChargeSaleFormSchemaOptions) {
  return z
    .object({
      paymentType: z.enum(["CASH", "INSTALLMENTS"]),
      method: createSelectablePaymentMethodSchema(),
      customerId: z.string().min(1).nullable(),
      // NumericInput yields undefined when empty and NaN for unclear text.
      initialPayment: z.number().or(z.nan()).optional(),
    })
    .superRefine((values, context) => {
      const isInstallments = values.paymentType === "INSTALLMENTS";

      if (values.customerId === null && (hasPlan || isInstallments)) {
        context.addIssue({
          code: "custom",
          path: ["customerId"],
          message: hasPlan
            ? "Selecciona un cliente: la venta incluye un plan y la membresía es para él."
            : "Selecciona un cliente: una venta a plazos queda a su nombre.",
        });
      }

      const amount = values.initialPayment;

      if (!isInstallments || amount === undefined) {
        return;
      }

      const amountIssue = Number.isNaN(amount)
        ? "Escribe un abono válido en pesos enteros, sin centavos."
        : !Number.isInteger(amount)
          ? "El abono debe ser un número entero en pesos, sin centavos."
          : amount <= 0
            ? "El abono debe ser mayor que cero."
            : amount >= total
              ? `El abono debe ser menor que el total (${formatCurrency(total)}). Si paga todo, elige Contado.`
              : null;

      if (amountIssue) {
        context.addIssue({ code: "custom", path: ["initialPayment"], message: amountIssue });
      }
    });
}

/** The request of `POST /sales/*` for valid form values (never a total). */
export function buildCreateSaleRequest(
  values: ChargeSaleFormValues,
  cashRegisterId: string,
  items: SaleCreateLine[],
): CreateSaleRequest {
  if (values.paymentType === "CASH") {
    return {
      paymentType: "CASH",
      body: {
        cashRegisterId,
        ...(values.customerId ? { customerId: values.customerId } : {}),
        items,
        paymentMethod: values.method,
      },
    };
  }

  return {
    paymentType: "INSTALLMENTS",
    body: {
      cashRegisterId,
      customerId: values.customerId ?? "",
      items,
      ...(values.initialPayment !== undefined
        ? { initialPayment: { amount: values.initialPayment, method: values.method } }
        : {}),
    },
  };
}

/** Balance left after the written initial payment; never negative. */
export function getPendingBalance(total: number, initialPayment?: number): number {
  const paidAmount =
    typeof initialPayment === "number" && Number.isFinite(initialPayment)
      ? Math.max(0, initialPayment)
      : 0;

  return Math.max(0, total - paidAmount);
}
