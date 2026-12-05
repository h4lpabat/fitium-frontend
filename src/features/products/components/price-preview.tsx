import { ValuePreview } from "@/shared/ui/atoms/value-preview";
import { MIN_PRODUCT_PRICE } from "@/features/products/types/product-form";
import { formatCurrency } from "@/shared/utils/format";

/** How the typed price will be read, once it reaches the minimum price. */
function PricePreview({ value }: { value: number | undefined }) {
  return (
    <ValuePreview
      value={
        value !== undefined && value >= MIN_PRODUCT_PRICE
          ? formatCurrency(value)
          : null
      }
      emptyText="Escribe el precio para ver cómo se interpretará."
    />
  );
}

export { PricePreview };
