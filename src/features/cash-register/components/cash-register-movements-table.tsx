import { Plus, Receipt } from "lucide-react";
import { Link } from "react-router-dom";

import {
  cashRegisterMovementColumns,
  cashRegisterMovementFeatures,
  getCashRegisterMovementSearchText,
} from "@/features/cash-register/components/cash-register-movement.columns";
import type { CashRegisterMovement } from "@/features/cash-register/types/cash-register.type";
import { useListTable } from "@/shared/hooks/use-list-table";
import { Button } from "@/shared/ui/atoms/button";
import { ListDataTable } from "@/shared/ui/organisms/list-data-table";

type CashRegisterMovementsTableProps = {
  movements: CashRegisterMovement[];
  /** Reload in progress with movements already on screen. */
  isRefreshing?: boolean;
};

const MOVEMENTS_TITLE = "Movimientos del turno";

/** Sales and payments of the shift, newest first, each linked to its sale. */
function CashRegisterMovementsTable({
  movements,
  isRefreshing = false,
}: CashRegisterMovementsTableProps) {
  const list = useListTable({
    features: cashRegisterMovementFeatures,
    columns: cashRegisterMovementColumns,
    data: movements,
    getRowId: (movement) => movement.id,
    getSearchText: getCashRegisterMovementSearchText,
    initialSorting: [{ id: "occurredAt", desc: true }],
  });
  const hasExcludedMovements = movements.some(
    (movement) => movement.isExcludedFromTotals,
  );

  return (
    <ListDataTable
      list={list}
      title={MOVEMENTS_TITLE}
      description={
        <>
          Ventas y abonos registrados en esta caja desde la apertura.
          {hasExcludedMovements ? (
            <span className="mt-1 block text-xs">
              Los pagos de ventas anuladas se muestran pero no suman en los
              totales de la caja.
            </span>
          ) : null}
        </>
      }
      caption={MOVEMENTS_TITLE}
      search={{ label: "Buscar movimientos", placeholder: "Venta, método o tipo" }}
      busy={isRefreshing}
      empty={{
        title: "Aún no hay movimientos en este turno",
        description:
          "Las ventas y los abonos aparecerán aquí en cuanto se registren.",
        icon: Receipt,
        action: (
          <Button asChild variant="outline">
            <Link to="/ventas/nueva">
              <Plus aria-hidden="true" />
              Registrar venta
            </Link>
          </Button>
        ),
      }}
    />
  );
}

export { CashRegisterMovementsTable };
