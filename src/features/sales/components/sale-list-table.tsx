import { CalendarMinus, RotateCcw } from "lucide-react";

import { useListTable } from "@/shared/hooks/use-list-table";
import { Button } from "@/shared/ui/atoms/button";
import { ListDataTable } from "@/shared/ui/organisms/list-data-table";

import type { SaleListRow } from "../utils/sale-list";
import { saleListColumns, saleListFeatures } from "./sale-list.columns";

type SaleListTableProps = {
  rows: SaleListRow[];
  isRefreshing: boolean;
  filterSignature: string;
  hasFilters: boolean;
  onClearFilters: () => void;
  onShowPreviousDay: () => void;
};

function SaleListTable({
  rows,
  isRefreshing,
  filterSignature,
  hasFilters,
  onClearFilters,
  onShowPreviousDay,
}: SaleListTableProps) {
  const list = useListTable({
    features: saleListFeatures,
    columns: saleListColumns,
    data: rows,
    getRowId: (row) => row.id,
    initialSorting: [{ id: "createdAt", desc: true }],
    filterKey: filterSignature,
  });

  return (
    <ListDataTable
      list={list}
      title="Ventas del día"
      description="Consulta el número, la hora, el cliente, el tipo, el total y el estado de cada venta."
      caption="Lista de ventas del día"
      busy={isRefreshing}
      empty={{
        title: hasFilters ? "Sin ventas con estos filtros" : "Sin ventas este día",
        description: hasFilters
          ? "No hay ventas que coincidan con los filtros seleccionados."
          : "Todavía no se ha registrado ninguna venta en este día.",
        action: hasFilters ? (
          <Button type="button" variant="outline" onClick={onClearFilters}>
            <RotateCcw aria-hidden="true" />
            Limpiar filtros
          </Button>
        ) : (
          <Button type="button" variant="outline" onClick={onShowPreviousDay}>
            <CalendarMinus aria-hidden="true" />
            Ver el día anterior
          </Button>
        ),
      }}
    />
  );
}

export { SaleListTable };
