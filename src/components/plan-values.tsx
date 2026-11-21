import { Badge } from "@/components/ui";
import { formatCurrency } from "@/lib/format";
import { cn } from "cn";

function PlanPrice({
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

function PlanStatusBadge({ status }: { status: boolean }) {
  if (status) {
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

export { PlanStatusBadge, PlanPrice };
