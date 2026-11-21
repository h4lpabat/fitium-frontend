import { Badge } from "@/components/ui";
import { formatCurrency } from "@/lib/format";
import { LOW_STOCK_THRESHOLD, getProductStockLabel } from "@/lib/product";
import { cn } from "@/lib/utils";

function formatUnits(stock: number) {
  return `${stock} ${stock === 1 ? "unidad" : "unidades"}`;
}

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
    return (
      <Badge variant="warning">
        {formatUnits(stock)} · {getProductStockLabel(stock).toLowerCase()}
      </Badge>
    );
  }

  return (
    <Badge
      variant="outline"
      className="border-transparent bg-muted text-muted-foreground"
    >
      {formatUnits(stock)}
    </Badge>
  );
}

export { ProductPrice, ProductStatusBadge, ProductStockBadge };
