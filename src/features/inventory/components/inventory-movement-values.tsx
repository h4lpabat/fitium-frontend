import type { InventoryMovementType } from "@/features/inventory/types/inventory.type";
import {
  formatQuantity,
  inventoryMovementTypeLabels,
} from "@/features/inventory/utils/inventory";
import { Badge } from "@/shared/ui/atoms/badge";
import { cn } from "@/shared/utils/utils";

const UNKNOWN_MOVEMENT_TYPE_LABEL = "Otro movimiento";

function InventoryMovementTypeBadge({
  type,
}: {
  type: InventoryMovementType;
}) {
  // A code the backend adds later must never show up blank or raw.
  // Own keys only: "constructor" or "toString" must not resolve to Object.prototype members.
  const label = Object.hasOwn(inventoryMovementTypeLabels, type)
    ? inventoryMovementTypeLabels[type]
    : UNKNOWN_MOVEMENT_TYPE_LABEL;

  if (type === "IN") {
    return <Badge variant="success">{label}</Badge>;
  }

  if (type === "SALE") {
    return <Badge variant="info">{label}</Badge>;
  }

  if (type === "ADJUSTMENT") {
    return <Badge variant="warning">{label}</Badge>;
  }

  return <Badge variant="muted">{label}</Badge>;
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
