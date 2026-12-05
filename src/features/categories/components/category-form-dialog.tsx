import { zodResolver } from "@hookform/resolvers/zod";
import { Tag } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormDialog } from "@/shared/ui/organisms/form-dialog";
import { FormField } from "@/shared/ui/molecules/form-field";
import { Input } from "@/shared/ui";
import { useSaveCategoryMutation } from "@/features/categories/hooks/use-save-category-mutation";
import type { Category } from "@/features/categories/types/category";
import {
  CATEGORY_FORM_COPY,
  categoryFormSchema,
  type CategoryFormMode,
  type CategoryFormValues,
} from "@/features/categories/types/category-form";

import { focusCategoryListHeading } from "./category-list-heading";

type CategoryFormDialogProps = {
  mode: CategoryFormMode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Categoría a editar (solo en modo `edit`). */
  category?: Category | null;
  returnFocusTo?: () => HTMLElement | null;
};

function CategoryFormDialog({
  mode,
  open,
  onOpenChange,
  category = null,
  returnFocusTo,
}: CategoryFormDialogProps) {
  const copy = CATEGORY_FORM_COPY[mode];
  const formId = `category-${mode}-form`;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: { name: "" },
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  // Al abrir, el formulario parte del nombre actual (o vacío al crear).
  useEffect(() => {
    if (open) {
      reset({ name: category?.name ?? "" });
    }
  }, [open, category, reset]);

  const saveMutation = useSaveCategoryMutation({
    mode,
    category,
    onSaved: () => onOpenChange(false),
  });

  const isPending = saveMutation.isPending || isSubmitting;

  const handleFormSubmit = handleSubmit((values) => {
    if (saveMutation.isPending) {
      return;
    }
    // El servidor no se entera de un nombre sin cambios (solo espacios).
    if (mode === "edit" && values.name === category?.name) {
      toast.info("Sin cambios", {
        description: "La categoría conserva el mismo nombre.",
      });
      onOpenChange(false);
      return;
    }
    saveMutation.mutate(values);
  });

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={copy.title}
      description={copy.description}
      formId={formId}
      onSubmit={handleFormSubmit}
      pending={isPending}
      isDirty={isDirty}
      submitLabel={copy.submitLabel}
      submitDisabled={mode === "edit" && !category}
      errorTitle={copy.errorTitle}
      errorMessage={saveMutation.errorMessage}
      onClosed={() => {
        reset();
        saveMutation.reset();
      }}
      returnFocusTo={returnFocusTo}
      fallbackFocus={focusCategoryListHeading}
    >
      <FormField
        id={`${formId}-name`}
        label="Nombre de la categoría"
        icon={Tag}
        error={errors.name?.message}
      >
        {(control) => (
          <Input
            {...control}
            type="text"
            placeholder="Ej. Suplementos, Ropa, Accesorios…"
            readOnly={saveMutation.isPending}
            autoFocus
            {...register("name")}
          />
        )}
      </FormField>
    </FormDialog>
  );
}

export { CategoryFormDialog };
