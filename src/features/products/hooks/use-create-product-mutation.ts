import { createProduct, getProductErrorMessage } from "@/features/products/api/product.api";
import type { ProductFormValues } from "@/features/products/types/product-form";
import { queryKeys } from "@/shared/api/query-keys";
import { useToastMutation } from "@/shared/hooks/use-toast-mutation";
import { formatDisplayName } from "@/shared/utils/display-text";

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
      description: `«${formatDisplayName(values.name)}» se agregó al inventario.`,
    }),
    errorDisplay: "inline",
    errorTitle: "No pudimos crear el producto",
    errorFallback: "Revisa los datos e inténtalo de nuevo.",
    getErrorMessage: getProductErrorMessage,
    onSuccess: () => onCreated(),
  });
}
