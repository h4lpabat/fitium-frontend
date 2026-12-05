// TODO(migration): import from "@/features/products/api/product.api" once the
// products tests mock that path instead of the "@/api/product.api" shim.
import { getProductErrorMessage } from "@/api/product.api";

/** Message of the error screen when the products list does not load. */
export function getProductListErrorMessage(error: unknown): string {
  return getProductErrorMessage(
    error,
    "Revisa tu conexión e inténtalo de nuevo.",
  );
}
