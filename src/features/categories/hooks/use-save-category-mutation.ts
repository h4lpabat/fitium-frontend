import { queryKeys } from "@/shared/api/query-keys";
import {
  createCategory,
  editCategory,
  getCategoryErrorMessage,
} from "@/features/categories/api/category.api";
import type { Category } from "@/features/categories/types/category";
import {
  CATEGORY_FORM_COPY,
  type CategoryFormMode,
  type CategoryFormValues,
} from "@/features/categories/types/category-form";
import { useToastMutation } from "@/shared/hooks/use-toast-mutation";

type UseSaveCategoryMutationOptions = {
  mode: CategoryFormMode;
  /** Categoría a editar (solo en modo `edit`). */
  category: Category | null;
  onSaved: () => void;
};

/** Crea o edita una categoría; el error se muestra dentro del formulario. */
export function useSaveCategoryMutation({
  mode,
  category,
  onSaved,
}: UseSaveCategoryMutationOptions) {
  const copy = CATEGORY_FORM_COPY[mode];

  return useToastMutation({
    mutationFn: ({ name }: CategoryFormValues) => {
      if (mode === "create") {
        return createCategory(name);
      }
      if (!category) {
        throw new Error("No se identificó la categoría que se intenta editar.");
      }
      return editCategory(category.id, name);
    },
    invalidateKeys: [queryKeys.categories.all],
    successToast: (_savedCategory, { name }) => copy.successToast(name),
    errorDisplay: "inline",
    errorTitle: copy.errorTitle,
    errorFallback: copy.errorFallback,
    getErrorMessage: getCategoryErrorMessage,
    onSuccess: () => onSaved(),
  });
}
