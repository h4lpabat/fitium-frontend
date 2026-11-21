import { Badge } from "@/components/ui";
import { formatCurrency } from "@/lib/format";
import { LOW_STOCK_THRESHOLD } from "@/lib/product";
import { cn } from "@/lib/utils";

function ProductPrice({
  price,
  className,
}: {
  price?: number | null;
  className?: string;
}) {
  if (price == null || !Number.isFinite(price)) {
    return <span className="text-muted-foreground">—</span>;
  }

  return (
    <span className={cn("tabular-nums", className)}>
      {formatCurrency(price)}
    </span>
  );
}

function ProductStatusBadge({ isActive }: { isActive: boolean }) {
  if (isActive) {
    return <Badge variant="success">Activo</Badge>;
  }

  return (
    <Badge
      variant="outline"
      className="border-transparent bg-muted text-muted-foreground"
    >
      Inactivo
    </Badge>
  );
}

function ProductStockBadge({ stock }: { stock: number }) {
  if (!Number.isFinite(stock)) {
    return <span className="text-muted-foreground">—</span>;
  }

  if (stock <= 0) {
    return <Badge variant="destructive">Agotado</Badge>;
  }

  if (stock <= LOW_STOCK_THRESHOLD) {
    return <Badge variant="warning">{stock} unidades</Badge>;
  }

  return (
    <Badge
      variant="outline"
      className="border-transparent bg-muted text-muted-foreground"
    >
      {stock} unidades
    </Badge>
  );
}

export { ProductPrice, ProductStatusBadge, ProductStockBadge };
