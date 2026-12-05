import { getProductErrorMessage } from "@/features/products/api/product.api";

/** Message of the error screen when the products list does not load. */
export function getProductListErrorMessage(error: unknown): string {
  return getProductErrorMessage(
    error,
    "Revisa tu conexión e inténtalo de nuevo.",
  );
}
