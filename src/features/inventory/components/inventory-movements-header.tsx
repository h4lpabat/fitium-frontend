import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

import type { InventoryMovementRow } from "@/features/inventory/types/inventory.type";
import { formatQuantity } from "@/features/inventory/utils/inventory";
import { summarizeInventoryMovementTotals } from "@/features/inventory/utils/inventory-movement-list";
import { Button } from "@/shared/ui/atoms/button";
import { PageHeader } from "@/shared/ui/atoms/page-header";

/** "Unidades: +5 ingresadas · −2 descontadas". */
function getUnitsSummary(rows: InventoryMovementRow[]) {
  const { inbound, outbound } = summarizeInventoryMovementTotals(rows);
  const inboundLabel = `${inbound > 0 ? "+" : ""}${formatQuantity(inbound)}`;
  const outboundLabel = `${outbound > 0 ? "−" : ""}${formatQuantity(outbound)}`;

  return `Unidades: ${inboundLabel} ingresadas · ${outboundLabel} descontadas`;
}

/** Way back, title and units of the movements shown (none without rows). */
function InventoryMovementsHeader({ rows }: { rows: InventoryMovementRow[] }) {
  return (
    <div>
      <Button asChild variant="ghost" size="sm" className="-ml-3 text-muted-foreground">
        <Link to="/productos">
          <ArrowLeft aria-hidden="true" />
          Volver a productos
        </Link>
      </Button>
      <PageHeader
        title="Movimientos de inventario"
        description={rows.length > 0 ? getUnitsSummary(rows) : undefined}
      />
    </div>
  );
}

export { InventoryMovementsHeader };
