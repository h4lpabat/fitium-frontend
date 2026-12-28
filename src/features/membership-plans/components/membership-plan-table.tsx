import { useMemo } from "react";

import { useListTable } from "@/shared/hooks/use-list-table";
import { useLostFocusFallback } from "@/shared/hooks/use-lost-focus-fallback";
import { Button } from "@/shared/ui/atoms/button";
import { CountFilterGroup } from "@/shared/ui/molecules/count-filter-group";
import { ListDataTable } from "@/shared/ui/organisms/list-data-table";
import { ListSortToggle } from "@/shared/ui/organisms/list-sort-toggle";
import {
  filterByStatus,
  getStatusFilterOptions,
  type StatusFilter,
} from "@/shared/utils/status-filter";

import type { MembershipPlan } from "../types/membership-plan";
import {
  getPlanSearchText,
  planColumns,
  planFeatures,
  type PlanTableMeta,
} from "./membership-plan.columns";
import { focusPlanListHeading, PLAN_LIST_HEADING_ID } from "./plan-list-heading";

const ALPHABETICAL_ORDER = [{ id: "name", desc: false }];

type MembershipPlanTableProps = {
  plans: MembershipPlan[];
  statusFilter: StatusFilter;
  onStatusFilterChange: (statusFilter: StatusFilter) => void;
  meta: PlanTableMeta;
  isBusy: boolean;
};

/** Compact list: figures that filter, search and dense rows. */
function MembershipPlanTable({
  plans,
  statusFilter,
  onStatusFilterChange,
  meta,
  isBusy,
}: MembershipPlanTableProps) {
  const filteredPlans = useMemo(
    () => filterByStatus(plans, statusFilter),
    [plans, statusFilter],
  );
  const list = useListTable({
    features: planFeatures,
    columns: planColumns,
    data: filteredPlans,
    getRowId: (row) => row.id,
    meta,
    getSearchText: getPlanSearchText,
    filterKey: statusFilter,
    initialSorting: ALPHABETICAL_ORDER,
  });
  const lostFocusHandlers = useLostFocusFallback(focusPlanListHeading);

  function handleShowAllButtonClick() {
    list.setSearch("");
    onStatusFilterChange("all");
  }

  return (
    <div {...lostFocusHandlers}>
      <ListDataTable
        list={list}
        title="Listado de planes"
        rowLayout="rows"
        summary={
          <CountFilterGroup
            label="Filtrar por estado"
            options={getStatusFilterOptions(plans, "masculine")}
            value={statusFilter}
            onValueChange={onStatusFilterChange}
          />
        }
        headingProps={{ id: PLAN_LIST_HEADING_ID, tabIndex: -1 }}
        caption="Listado de planes"
        search={{ label: "Buscar planes", placeholder: "Buscar planes…" }}
        actions={<ListSortToggle table={list.table} columnId="name" />}
        empty={{
          title: "Sin resultados",
          description: list.hasSearch
            ? "No hay planes que coincidan con la búsqueda y el estado elegidos."
            : "No hay planes en este estado.",
          action: (
            <Button variant="outline" onClick={handleShowAllButtonClick}>
              Ver todos los planes
            </Button>
          ),
        }}
        busy={isBusy}
      />
    </div>
  );
}

export { MembershipPlanTable };
