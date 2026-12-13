import { zodResolver } from "@hookform/resolvers/zod";
import { Boxes, Package } from "lucide-react";
import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";

import { FormDialog } from "@/shared/ui/organisms/form-dialog";
import { FormField } from "@/shared/ui/molecules/form-field";
import { NumericField } from "@/shared/ui/organisms/numeric-field";
import { ValuePreview } from "@/shared/ui/atoms/value-preview";
import { Input } from "@/shared/ui";
import { useInventoryMovementMutation } from "@/features/products/hooks/use-inventory-movement-mutation";
import {
  INVENTORY_MOVEMENT_COPY,
  INVENTORY_MOVEMENT_FORM_SCHEMAS,
  type InventoryMovementFormValues,
  type InventoryMovementMode,
} from "@/features/products/types/inventory-movement-form";
import type { ProductWithCategoryRow } from "@/features/products/types/product.type";
import { formatUnits } from "@/features/products/utils/product";
import { cn } from "@/shared/utils/utils";
import { formatDisplayName } from "@/shared/utils/display-text";

import { focusProductListHeading } from "./product-list-heading";

type ProductInventoryMovementDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: ProductWithCategoryRow | null;
  mode: InventoryMovementMode;
  returnFocusTo?: () => HTMLElement | null;
};

const FORM_ID = "product-inventory-movement-form";
const UNCHANGED_NOTICE_ID = `${FORM_ID}-quantity-unchanged`;

/** Form to register an inventory entry or adjustment for one product. */
function ProductInventoryMovementDialog({
  open,
  onOpenChange,
  product,
  mode,
  returnFocusTo,
}: ProductInventoryMovementDialogProps) {
  const copy = INVENTORY_MOVEMENT_COPY[mode];
  const getDefaultQuantity = () =>
    mode === "adjustment" ? (product?.stock ?? 0) : 1;

  const {
    handleSubmit,
    reset,
    control,
    formState: { isDirty, isSubmitting },
  } = useForm<InventoryMovementFormValues>({
    resolver: zodResolver(INVENTORY_MOVEMENT_FORM_SCHEMAS[mode]),
    defaultValues: { quantity: getDefaultQuantity() },
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  useEffect(() => {
    if (open && product) {
      reset({ quantity: mode === "adjustment" ? product.stock : 1 });
    }
  }, [open, product, mode, reset]);

  const quantityValue = useWatch({ control, name: "quantity" });
  const isAdjustmentUnchanged =
    mode === "adjustment" &&
    product !== null &&
    quantityValue === product.stock;

  const mutation = useInventoryMovementMutation({
    mode,
    product,
    onSaved: () => onOpenChange(false),
  });

  const isPending = mutation.isPending || isSubmitting;

  const handleFormSubmit = handleSubmit((values) => {
    if (mutation.isPending || isAdjustmentUnchanged) {
      return;
    }
    mutation.mutate(values);
  });

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={copy.title}
      description={copy.description}
      formId={FORM_ID}
      onSubmit={handleFormSubmit}
      pending={isPending}
      isDirty={isDirty}
      submitLabel={copy.submitLabel}
      pendingLabel={copy.pendingLabel}
      // Without a product or with the same stock there is nothing to save.
      submitDisabled={!product || isAdjustmentUnchanged}
      errorTitle={copy.errorTitle}
      errorMessage={mutation.errorMessage}
      onClosed={() => {
        reset();
        mutation.reset();
      }}
      returnFocusTo={returnFocusTo}
      fallbackFocus={focusProductListHeading}
    >
      <FormField id={`${FORM_ID}-name`} label="Nombre del producto" icon={Package}>
        {(a11y) => (
          <Input
            {...a11y}
            type="text"
            value={formatDisplayName(product?.name)}
            readOnly
            aria-readonly="true"
            className={cn(a11y.className, "bg-muted/40")}
          />
        )}
      </FormField>

      <div className="space-y-2">
        <NumericField
          control={control}
          name="quantity"
          id={`${FORM_ID}-quantity`}
          label={copy.quantityLabel}
          icon={Boxes}
          placeholder={copy.placeholder}
          readOnly={mutation.isPending}
          autoFocus
          help={copy.quantityHelp(product?.stock ?? 0)}
          describedBy={isAdjustmentUnchanged ? UNCHANGED_NOTICE_ID : undefined}
          renderPreview={(value) => (
            <ValuePreview
              label={copy.previewLabel}
              value={value !== undefined ? formatUnits(value) : null}
              emptyText="Escribe la cantidad para ver cómo se interpretará."
            />
          )}
        />
        {isAdjustmentUnchanged ? (
          <p id={UNCHANGED_NOTICE_ID} className="text-xs text-muted-foreground">
            El stock no cambió. Escribe un valor distinto para guardar el
            ajuste.
          </p>
        ) : null}
      </div>
    </FormDialog>
  );
}

export { ProductInventoryMovementDialog };
