import { ListDataTable } from "@/shared/ui/organisms/list-data-table";
import { useListTable } from "@/shared/hooks/use-list-table";

import type { MembershipPlan } from "../types/membership-plan";
import {
  getPlanSearchText,
  planColumns,
  planFeatures,
  type PlanTableMeta,
} from "./membership-plan.columns";
import { PLAN_LIST_HEADING_ID } from "./plan-list-heading";

type MembershipPlanTableProps = {
  plans: MembershipPlan[];
  meta: PlanTableMeta;
  busy: boolean;
};

function MembershipPlanTable({ plans, meta, busy }: MembershipPlanTableProps) {
  const list = useListTable({
    features: planFeatures,
    columns: planColumns,
    data: plans,
    getRowId: (row) => row.id,
    meta,
    getSearchText: getPlanSearchText,
  });

  return (
    <ListDataTable
      list={list}
      title="Listado de planes"
      description="Gestiona los planes disponibles para crear membresías."
      headingProps={{ id: PLAN_LIST_HEADING_ID, tabIndex: -1 }}
      caption="Listado de planes"
      search={{ label: "Buscar planes", placeholder: "Buscar planes…" }}
      empty={
        list.hasSearch
          ? {
              title: "Sin resultados",
              description: "No hay planes que coincidan con la búsqueda.",
            }
          : {
              title: "Sin planes",
              description: "No hay planes para mostrar.",
            }
      }
      busy={busy}
    />
  );
}

export { MembershipPlanTable };
