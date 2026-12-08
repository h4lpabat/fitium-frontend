import { CalendarDays } from "lucide-react";
import type { ReactNode } from "react";

import { useListTable } from "@/shared/hooks/use-list-table";
import { ListDataTable } from "@/shared/ui/organisms/list-data-table";

import type { MembershipListRow } from "../types/membership";
import {
  currentMembershipColumns,
  currentMembershipFeatures,
} from "./current-memberships.columns";

type CurrentMembershipsTableProps = {
  rows: MembershipListRow[];
  dateLabel: string;
  filterSignature: string;
  isRefreshing: boolean;
  /** Way out of the empty state (reset a filter, widen the range...). */
  emptyAction: ReactNode;
};

/** Tabla de membresías vigentes en la fecha consultada. */
function CurrentMembershipsTable({
  rows,
  dateLabel,
  filterSignature,
  isRefreshing,
  emptyAction,
}: CurrentMembershipsTableProps) {
  const list = useListTable({
    features: currentMembershipFeatures,
    columns: currentMembershipColumns,
    data: rows,
    getRowId: (row) => row.id,
    initialSorting: [{ id: "customer", desc: false }],
    filterKey: filterSignature,
  });

  return (
    <ListDataTable
      list={list}
      title="Listado de membresías"
      description={`Membresías activas al ${dateLabel}.`}
      caption="Membresías vigentes en la fecha consultada"
      busy={isRefreshing}
      empty={{
        title: "No hay membresías vigentes en esa fecha",
        description:
          "Prueba con otra fecha o cambia el filtro de plan para ver otros resultados.",
        action: emptyAction,
        icon: CalendarDays,
      }}
    />
  );
}

export { CurrentMembershipsTable };
