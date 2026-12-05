import { Badge } from "@/components/ui";
import { ActiveStatusBadge } from "@/components/values/active-status-badge";
import { MoneyAmount } from "@/components/values/money-amount";
import {
  LOW_STOCK_THRESHOLD,
  formatUnits,
  getProductStockLabel,
} from "@/features/products/utils/product";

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

function ProductStockBadge({ stock }: { stock: number }) {
  if (!Number.isFinite(stock)) {
    return <span className="text-muted-foreground">—</span>;
  }

  if (stock <= 0) {
    return <Badge variant="destructive">Agotado</Badge>;
  }

  if (stock <= LOW_STOCK_THRESHOLD) {
    return (
      <Badge variant="warning">
        {formatUnits(stock)} · {getProductStockLabel(stock).toLowerCase()}
      </Badge>
    );
  }

  return <Badge variant="muted">{formatUnits(stock)}</Badge>;
}

export { ProductPrice, ProductStatusBadge, ProductStockBadge };
