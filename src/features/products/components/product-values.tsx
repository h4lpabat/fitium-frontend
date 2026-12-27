import type { Product } from "@/features/products/types/product.type";
import { Badge } from "@/shared/ui";
import { ActiveStatusBadge } from "@/shared/ui/molecules/active-status-badge";
import { MoneyAmount } from "@/shared/ui/atoms/money-amount";
import {
  LOW_STOCK_THRESHOLD,
  formatUnits,
  getProductStockLabel,
} from "@/features/products/utils/product";
import { cn } from "@/shared/utils/utils";

function ProductPrice({
  price,
  className,
}: {
  price?: number | null;
  className?: string;
}) {
  return <MoneyAmount amount={price} className={className} />;
}

function ProductStatusBadge({ isActive }: { isActive: boolean }) {
  return <ActiveStatusBadge active={isActive} />;
}

type ProductStockProps = {
  product: Pick<Product, "isActive" | "stock">;
};

/** Same rule as the «Stock bajo» figure: inactive products are not sold. */
function getStockText({ isActive, stock }: ProductStockProps["product"]) {
  if (!Number.isFinite(stock)) return "—";
  if (stock <= 0) return getProductStockLabel(stock);
  if (isActive && stock <= LOW_STOCK_THRESHOLD) {
    return `${formatUnits(stock)} · ${getProductStockLabel(stock).toLowerCase()}`;
  }
  return formatUnits(stock);
}

/** Stock as plain text for the second line of a phone row. */
function ProductStockLine({ product }: ProductStockProps) {
  const { isActive, stock } = product;

  return (
    <>
      {isActive ? null : "Inactivo · "}
      <span
        className={cn(
          "tabular-nums",
          isActive && stock <= LOW_STOCK_THRESHOLD && "text-warning-subtle-foreground",
          isActive && stock <= 0 && "text-destructive",
        )}
      >
        {getStockText(product)}
      </span>
    </>
  );
}

function ProductStockBadge({ product }: ProductStockProps) {
  const { isActive, stock } = product;

  if (!Number.isFinite(stock)) {
    return <span className="text-muted-foreground">—</span>;
  }

  if (isActive && stock <= 0) {
    return <Badge variant="destructive">{getStockText(product)}</Badge>;
  }

  if (isActive && stock <= LOW_STOCK_THRESHOLD) {
    return <Badge variant="warning">{getStockText(product)}</Badge>;
  }

  return <Badge variant="muted">{getStockText(product)}</Badge>;
}

export { ProductPrice, ProductStatusBadge, ProductStockBadge, ProductStockLine };
