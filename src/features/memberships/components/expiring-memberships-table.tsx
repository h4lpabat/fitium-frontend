import { CalendarClock } from "lucide-react";

import { useListTable } from "@/shared/hooks/use-list-table";
import { ListDataTable } from "@/shared/ui/organisms/list-data-table";

import type { MembershipListRow } from "../types/membership";
import {
  expiringMembershipColumns,
  expiringMembershipFeatures,
} from "./expiring-memberships.columns";

type ExpiringMembershipsTableProps = {
  rows: MembershipListRow[];
  todayLabel: string;
  rangeEndLabel: string;
  filterSignature: string;
  isRefreshing: boolean;
};

/** Tabla de membresías activas con vencimiento próximo. */
function ExpiringMembershipsTable({
  rows,
  todayLabel,
  rangeEndLabel,
  filterSignature,
  isRefreshing,
}: ExpiringMembershipsTableProps) {
  const list = useListTable({
    features: expiringMembershipFeatures,
    columns: expiringMembershipColumns,
    data: rows,
    getRowId: (row) => row.id,
    initialSorting: [{ id: "endDate", desc: false }],
    filterKey: filterSignature,
  });

  return (
    <ListDataTable
      list={list}
      title="Próximos vencimientos"
      description={`Vencen entre el ${todayLabel} y el ${rangeEndLabel}, ambos incluidos.`}
      caption="Membresías activas que vencen en el rango seleccionado"
      busy={isRefreshing}
      empty={{
        title: "No hay membresías por vencer en este rango",
        description:
          "Prueba con un rango mayor para incluir más vencimientos.",
        icon: CalendarClock,
      }}
    />
  );
}

export { ExpiringMembershipsTable };
