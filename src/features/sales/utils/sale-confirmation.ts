import z from "zod";

import {
  createdSaleResponseSchema,
  type CreatedSaleOutput,
} from "../api/create-sale-response";

/**
 * Navigation state of `/ventas/:id/confirmacion`: only the charge screen sets
 * it, right after the server registered the sale. Without it (an old link,
 * a typed URL) the page is the plain sale detail.
 */
export type SaleConfirmationState = {
  createdSale: CreatedSaleOutput;
  /** Total shown to the cashier when charging (current server prices). */
  expectedTotal: number;
};

export function getSaleConfirmationPath(saleId: string): string {
  return `/ventas/${encodeURIComponent(saleId)}/confirmacion`;
}

const saleConfirmationStateSchema = z.object({
  createdSale: createdSaleResponseSchema,
  expectedTotal: z.number(),
});

/** The confirmation state if it belongs to this sale, otherwise `null`. */
export function readSaleConfirmationState(
  locationState: unknown,
  saleId: string | undefined,
): SaleConfirmationState | null {
  const parsed = saleConfirmationStateSchema.safeParse(locationState);

  if (!parsed.success || !saleId || parsed.data.createdSale.id !== saleId) {
    return null;
  }

  return parsed.data;
}
