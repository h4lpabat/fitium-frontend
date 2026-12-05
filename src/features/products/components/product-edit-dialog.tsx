import { zodResolver } from "@hookform/resolvers/zod";
import { CircleDollarSign, Package } from "lucide-react";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";

import { FormDialog } from "@/shared/ui/organisms/form-dialog";
import { FormField } from "@/shared/ui/molecules/form-field";
import { NumericField } from "@/shared/ui/organisms/numeric-field";
import { Input } from "@/shared/ui";
import { useUpdateProductMutation } from "@/features/products/hooks/use-update-product-mutation";
import {
  productEditSchema,
  type CategoriesStatus,
  type ProductCategoryOption,
  type ProductEditFormValues,
} from "@/features/products/types/product-form";
import type { ProductWithCategoryRow } from "@/features/products/types/product.type";

import { CategorySelectField } from "./category-select-field";
import { PricePreview } from "./price-preview";
import { ProductCurrentStock } from "./product-current-stock";
import { focusProductListHeading } from "./product-list-heading";

type ProductEditDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: ProductWithCategoryRow | null;
  /** Every category: the active ones and the product's current one are offered. */
  categories: ProductCategoryOption[];
  categoriesStatus: CategoriesStatus;
  returnFocusTo?: () => HTMLElement | null;
};

const FORM_ID = "product-edit-form";

/** Form to edit the name, category and price of a product. */
function ProductEditDialog({
  open,
  onOpenChange,
  product,
  categories,
  categoriesStatus,
  returnFocusTo,
}: ProductEditDialogProps) {
  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ProductEditFormValues>({
    resolver: zodResolver(productEditSchema),
    defaultValues: { categoryId: "", name: "", price: undefined },
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  // On open, the form starts from the product's current values.
  useEffect(() => {
    if (open && product) {
      reset({
        categoryId: product.category.id,
        name: product.name,
        price: product.price,
      });
    }
  }, [open, product, reset]);

  const mutation = useUpdateProductMutation({
    product,
    onUpdated: () => onOpenChange(false),
  });

  const categoryOptions = categories.filter(
    (category) => category.status || category.id === product?.category.id,
  );
  const isPending = mutation.isPending || isSubmitting;
  const cannotSubmit = !product || categoryOptions.length === 0;

  const handleFormSubmit = handleSubmit((values) => {
    if (mutation.isPending || cannotSubmit) {
      return;
    }
    mutation.mutate(values);
  });

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Editar producto"
      description="Actualiza el nombre, la categoría y el precio del producto."
      formId={FORM_ID}
      onSubmit={handleFormSubmit}
      pending={isPending}
      isDirty={isDirty}
      submitLabel="Guardar cambios"
      submitDisabled={cannotSubmit}
      errorTitle="No pudimos editar el producto"
      errorMessage={mutation.errorMessage}
      onClosed={() => {
        reset();
        mutation.reset();
      }}
      returnFocusTo={returnFocusTo}
      fallbackFocus={focusProductListHeading}
    >
      <Controller
        control={control}
        name="categoryId"
        render={({ field }) => (
          <CategorySelectField
            id={`${FORM_ID}-category`}
            error={errors.categoryId?.message}
            options={categoryOptions}
            status={categoriesStatus}
            isEmpty={false}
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

        <ProductCurrentStock
          id={`${FORM_ID}-stock-info`}
          stock={product ? product.stock : null}
        />
      </div>
    </FormDialog>
  );
}

export { ProductEditDialog };
