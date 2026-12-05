import { zodResolver } from "@hookform/resolvers/zod";
import { Boxes, CircleDollarSign, Package } from "lucide-react";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";

import { FormDialog } from "@/shared/ui/organisms/form-dialog";
import { FormField } from "@/shared/ui/molecules/form-field";
import { NumericField } from "@/shared/ui/organisms/numeric-field";
import { ValuePreview } from "@/shared/ui/atoms/value-preview";
import { Input } from "@/shared/ui";
import { useCreateProductMutation } from "@/features/products/hooks/use-create-product-mutation";
import {
  defaultProductFormValues,
  productFormSchema,
  type CategoriesStatus,
  type ProductCategoryOption,
  type ProductFormValues,
} from "@/features/products/types/product-form";
import { formatUnits } from "@/features/products/utils/product";

import { CategorySelectField } from "./category-select-field";
import { PricePreview } from "./price-preview";
import { focusProductListHeading } from "./product-list-heading";

type ProductCreateDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Active categories only. */
  categories: ProductCategoryOption[];
  categoriesStatus: CategoriesStatus;
};

const FORM_ID = "product-create-form";

/** Form to register a new product in the inventory. */
function ProductCreateDialog({
  open,
  onOpenChange,
  categories,
  categoriesStatus,
}: ProductCreateDialogProps) {
  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: defaultProductFormValues,
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  useEffect(() => {
    if (open) {
      reset(defaultProductFormValues);
    }
  }, [open, reset]);

  const mutation = useCreateProductMutation({
    onCreated: () => onOpenChange(false),
  });

  const isPending = mutation.isPending || isSubmitting;
  const hasCategories = categories.length > 0;

  const handleFormSubmit = handleSubmit((values) => {
    if (mutation.isPending) {
      return;
    }
    mutation.mutate(values);
  });

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Nuevo producto"
      description="Registra un producto en el inventario y asígnalo a una categoría."
      formId={FORM_ID}
      onSubmit={handleFormSubmit}
      pending={isPending}
      isDirty={isDirty}
      submitLabel="Guardar producto"
      submitDisabled={!hasCategories}
      errorTitle="No pudimos crear el producto"
      errorMessage={mutation.errorMessage}
      onClosed={() => {
        reset(defaultProductFormValues);
        mutation.reset();
      }}
      fallbackFocus={focusProductListHeading}
    >
      <Controller
        control={control}
        name="categoryId"
        render={({ field }) => (
          <CategorySelectField
            id={`${FORM_ID}-category`}
            error={errors.categoryId?.message}
            options={categories}
            status={categoriesStatus}
            isEmpty={!hasCategories}
            value={field.value}
            onValueChange={field.onChange}
            triggerRef={field.ref}
          />
        )}
      />

      <FormField
        id={`${FORM_ID}-name`}
        label="Nombre del producto"
        icon={Package}
        error={errors.name?.message}
      >
        {(a11y) => (
          <Input
            {...a11y}
            type="text"
            placeholder="Ej. Proteína whey, guantes, botella…"
            readOnly={mutation.isPending}
            autoFocus
            {...register("name")}
          />
        )}
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <NumericField
          control={control}
          name="price"
          id={`${FORM_ID}-price`}
          label="Precio unitario"
          icon={CircleDollarSign}
          placeholder="Ej. 45.000"
          readOnly={mutation.isPending}
          renderPreview={(value) => <PricePreview value={value} />}
        />
        <NumericField
          control={control}
          name="stock"
          id={`${FORM_ID}-stock`}
          label="Stock inicial"
          icon={Boxes}
          placeholder="1"
          readOnly={mutation.isPending}
          renderPreview={(value) => (
            <ValuePreview
              value={value !== undefined ? formatUnits(value) : null}
              emptyText="Escribe el stock para ver cómo se interpretará."
            />
          )}
        />
      </div>
    </FormDialog>
  );
}

export { ProductCreateDialog };
