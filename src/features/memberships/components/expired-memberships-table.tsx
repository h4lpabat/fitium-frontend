import { CalendarX } from "lucide-react";
import type { ReactNode } from "react";

import { useListTable } from "@/shared/hooks/use-list-table";
import { ListDataTable } from "@/shared/ui/organisms/list-data-table";

import type { ExpiredMembershipListRow } from "../types/membership";
import {
  expiredMembershipColumns,
  expiredMembershipFeatures,
  getExpiredMembershipSearchText,
} from "./expired-memberships.columns";

type ExpiredMembershipsTableProps = {
  rows: ExpiredMembershipListRow[];
  rangeStartLabel: string;
  filterSignature: string;
  isRefreshing: boolean;
  /** Way out of the empty state (widen the range...). */
  emptyAction: ReactNode;
};

/** Customers whose latest membership is over, searchable by name or phone. */
function ExpiredMembershipsTable({
  rows,
  rangeStartLabel,
  filterSignature,
  isRefreshing,
  emptyAction,
}: ExpiredMembershipsTableProps) {
  const list = useListTable({
    features: expiredMembershipFeatures,
    columns: expiredMembershipColumns,
    data: rows,
    getRowId: (row) => row.id,
    getSearchText: getExpiredMembershipSearchText,
    initialSorting: [{ id: "endDate", desc: true }],
    filterKey: filterSignature,
  });

  return (
    <ListDataTable
      list={list}
      title="Clientes sin renovar"
      description={`Vencieron desde el ${rangeStartLabel}. No incluye a quienes ya renovaron.`}
      caption="Clientes con la membresía vencida en el rango seleccionado"
      search={{
        label: "Buscar clientes con membresía vencida",
        placeholder: "Nombre o teléfono…",
      }}
      busy={isRefreshing}
      empty={{
        title: list.hasSearch
          ? "Sin resultados en este rango"
          : "No hay membresías vencidas en este rango",
        description: list.hasSearch
          ? "Puede que el cliente esté al día o que su membresía venciera antes."
          : "Los clientes con vencimientos en estas fechas están al día.",
        action: emptyAction,
        icon: CalendarX,
      }}
    />
  );
}

export { ExpiredMembershipsTable };
