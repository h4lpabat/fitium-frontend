import type { Ref } from "react";

import { FormField } from "@/shared/ui/molecules/form-field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui";
import type {
  CategoriesStatus,
  ProductCategoryOption,
} from "@/features/products/types/product-form";

import { formatDisplayName } from "@/shared/utils/display-text";

import { CategoriesStatusNotice } from "./categories-status-notice";

type CategorySelectFieldProps = {
  id: string;
  error?: string;
  options: ProductCategoryOption[];
  status: CategoriesStatus;
  isEmpty: boolean;
  value: string;
  onValueChange: (value: string) => void;
  triggerRef: Ref<HTMLButtonElement>;
};

/**
 * Category select. The forms wrap it in a `Controller` and pass `field.ref` as
 * `triggerRef`: if the category is missing, RHF moves the focus to it.
 */
function CategorySelectField({
  id,
  error,
  options,
  status,
  isEmpty,
  value,
  onValueChange,
  triggerRef,
}: CategorySelectFieldProps) {
  return (
    <div className="space-y-2">
      <FormField id={id} label="Categoría" error={error}>
        {(a11y) => (
          <Select
            value={value}
            onValueChange={onValueChange}
            disabled={options.length === 0}
          >
            <SelectTrigger ref={triggerRef} {...a11y} className="w-full">
              <SelectValue placeholder="Selecciona una categoría" />
            </SelectTrigger>
            <SelectContent>
              {options.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {formatDisplayName(category.name)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </FormField>
      <CategoriesStatusNotice status={status} isEmpty={isEmpty} selectId={id} />
    </div>
  );
}

export { CategorySelectField };
