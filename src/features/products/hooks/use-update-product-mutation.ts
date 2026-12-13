import { getProductErrorMessage, updateProduct } from "@/features/products/api/product.api";
import type { ProductEditFormValues } from "@/features/products/types/product-form";
import type { ProductWithCategoryRow } from "@/features/products/types/product.type";
import { queryKeys } from "@/shared/api/query-keys";
import { useToastMutation } from "@/shared/hooks/use-toast-mutation";
import { formatDisplayName } from "@/shared/utils/display-text";

type UseUpdateProductMutationOptions = {
  /** Product being edited; `null` while none is selected. */
  product: ProductWithCategoryRow | null;
  onUpdated: () => void;
};

/** Updates name, category and price of a product; the error stays inline. */
export function useUpdateProductMutation({
  product,
  onUpdated,
}: UseUpdateProductMutationOptions) {
  return useToastMutation({
    mutationFn: (values: ProductEditFormValues) => {
      if (!product) {
        throw new Error("No se identificó el producto que se intenta editar.");
      }
      return updateProduct(product.id, values);
    },
    invalidateKeys: [queryKeys.products.all],
    successToast: (_updatedProduct, values) => ({
      title: "Producto actualizado",
      description: `Los cambios de «${formatDisplayName(values.name)}» se guardaron correctamente.`,
    }),
    errorDisplay: "inline",
    errorTitle: "No pudimos editar el producto",
    errorFallback: "Revisa los datos e inténtalo de nuevo.",
    getErrorMessage: getProductErrorMessage,
    onSuccess: () => onUpdated(),
  });
}
