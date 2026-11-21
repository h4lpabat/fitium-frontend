import { Badge } from "@/components/ui";
import {
  formatQuantity,
  inventoryMovementTypeLabels,
} from "@/lib/inventory";
import { cn } from "@/lib/utils";
import type { InventoryMovementType } from "@/types/inventory.type";

function InventoryMovementTypeBadge({
  type,
}: {
  type: InventoryMovementType;
}) {
  const label = inventoryMovementTypeLabels[type];

  if (type === "IN") {
    return <Badge variant="success">{label}</Badge>;
  }

  if (type === "SALE") {
    return <Badge variant="info">{label}</Badge>;
  }

  if (type === "ADJUSTMENT") {
    return <Badge variant="warning">{label}</Badge>;
  }

  return (
    <Badge
      variant="outline"
      className="border-transparent bg-muted text-muted-foreground"
    >
      {label}
    </Badge>
  );
}

function InventoryMovementQuantity({ quantity }: { quantity: number }) {
  if (!Number.isFinite(quantity)) {
    return <span className="text-muted-foreground">—</span>;
  }

  if (quantity === 0) {
    return <span className="text-muted-foreground">0</span>;
  }

  const isInbound = quantity > 0;
  const amount = formatQuantity(quantity);
  const isSingular = Math.abs(quantity) === 1;
  const changeLabel = isInbound
    ? isSingular
      ? "unidad agregada"
      : "unidades agregadas"
    : isSingular
      ? "unidad descontada"
      : "unidades descontadas";

  return (
    <span
      className={cn(
        "inline-flex items-center justify-end gap-1 font-medium tabular-nums",
        isInbound ? "text-success" : "text-destructive",
      )}
    >
      <span aria-hidden="true">
        {isInbound ? "+" : "−"}
        {amount}
      </span>
      <span className="sr-only">
        {amount} {changeLabel}
      </span>
    </span>
  );
}

export { InventoryMovementQuantity, InventoryMovementTypeBadge };
