import { ArrowDown, ArrowLeftRight, ArrowUp } from "lucide-react";
import { useMemo } from "react";

import type { InventoryMovementRow } from "@/features/inventory/types/inventory.type";
import { formatQuantity } from "@/features/inventory/utils/inventory";
import { summarizeInventoryMovementTotals } from "@/features/inventory/utils/inventory-movement-list";
import { StatCard } from "@/shared/ui/atoms/stat-card";

function InventoryMovementStats({
  rows,
  hasFilters,
}: {
  rows: InventoryMovementRow[];
  hasFilters: boolean;
}) {
  const totals = useMemo(() => summarizeInventoryMovementTotals(rows), [rows]);

  return (
    <section className="grid gap-4 sm:grid-cols-3">
      <StatCard
        label="Movimientos"
        value={formatQuantity(rows.length)}
        hint={
          hasFilters
            ? "Con los filtros seleccionados"
            : "Registrados en total"
        }
        icon={ArrowLeftRight}
      />
      <StatCard
        label="Unidades ingresadas"
        value={
          totals.inbound > 0 ? `+${formatQuantity(totals.inbound)}` : "0"
        }
        hint="Entradas, cancelaciones y ajustes positivos"
        icon={ArrowDown}
      />
      <StatCard
        label="Unidades descontadas"
        value={formatQuantity(totals.outbound)}
        hint="Ventas y ajustes negativos"
        icon={ArrowUp}
      />
    </section>
  );
}

export { InventoryMovementStats };
