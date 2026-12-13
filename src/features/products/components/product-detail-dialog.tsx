import { DetailDialog } from "@/shared/ui/organisms/detail-dialog";
import { Badge } from "@/shared/ui";
import type { ProductWithCategoryRow } from "@/features/products/types/product.type";
import {
  formatUnits,
  getProductStockLabel,
} from "@/features/products/utils/product";

import { formatDisplayName } from "@/shared/utils/display-text";

import { focusProductListHeading } from "./product-list-heading";
import {
  ProductPrice,
  ProductStatusBadge,
  ProductStockBadge,
} from "./product-values";

type ProductDetailDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: ProductWithCategoryRow | null;
  returnFocusTo?: () => HTMLElement | null;
};

function ProductDetailSummary({ product }: { product: ProductWithCategoryRow }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-muted/30 p-4">
      <div className="space-y-1">
        <p className="text-xs font-medium text-muted-foreground">Categoría</p>
        <Badge
          variant="outline"
          className="border-transparent bg-muted/60 text-muted-foreground"
        >
          {formatDisplayName(product.category.name)}
        </Badge>
      </div>
      <div className="space-y-1 text-right">
        <p className="text-xs font-medium text-muted-foreground">
          Estado del stock
        </p>
        <ProductStockBadge stock={product.stock} />
      </div>
    </div>
  );
}

function getProductDetailItems(product: ProductWithCategoryRow) {
  return [
    { label: "Producto", value: formatDisplayName(product.name) },
    {
      label: "Precio unitario",
      value: <ProductPrice price={product.price} />,
    },
    { label: "Stock disponible", value: formatUnits(product.stock) },
    {
      label: "Valor en inventario",
      value: <ProductPrice price={product.price * product.stock} />,
    },
    {
      label: "Estado",
      value: <ProductStatusBadge isActive={product.isActive} />,
    },
    {
      label: "Disponibilidad",
      value: getProductStockLabel(product.stock),
    },
  ];
}

/** Read-only detail of the selected product. */
function ProductDetailDialog({
  open,
  onOpenChange,
  product,
  returnFocusTo,
}: ProductDetailDialogProps) {
  return (
    <DetailDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Detalle del producto"
      description="Consulta la información registrada para este producto."
      summary={product ? <ProductDetailSummary product={product} /> : null}
      items={product ? getProductDetailItems(product) : []}
      returnFocusTo={returnFocusTo}
      fallbackFocus={focusProductListHeading}
    />
  );
}

export { ProductDetailDialog };
