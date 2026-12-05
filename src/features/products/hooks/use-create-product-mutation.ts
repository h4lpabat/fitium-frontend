// TODO(migration): import from "@/features/products/api/product.api" once the
// products tests mock that path instead of the "@/api/product.api" shim.
import { createProduct, getProductErrorMessage } from "@/api/product.api";
import type { ProductFormValues } from "@/features/products/types/product-form";
import { queryKeys } from "@/shared/api/query-keys";
import { useToastMutation } from "@/shared/hooks/use-toast-mutation";

type UseCreateProductMutationOptions = {
  onCreated: () => void;
};

/** Creates a product; the error is shown inside the form. */
export function useCreateProductMutation({
  onCreated,
}: UseCreateProductMutationOptions) {
  return useToastMutation({
    mutationFn: (values: ProductFormValues) => createProduct(values),
    invalidateKeys: [queryKeys.products.all],
    successToast: (_createdProduct, values) => ({
      title: "Producto creado",
      description: `"${values.name}" se agregó al inventario.`,
    }),
    errorDisplay: "inline",
    errorTitle: "No pudimos crear el producto",
    errorFallback: "Revisa los datos e inténtalo de nuevo.",
    getErrorMessage: getProductErrorMessage,
    onSuccess: () => onCreated(),
  });
}
