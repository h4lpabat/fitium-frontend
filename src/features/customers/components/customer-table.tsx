import { useMemo } from "react";

import { ListDataTable } from "@/shared/ui/organisms/list-data-table";
import { ListSortToggle } from "@/shared/ui/organisms/list-sort-toggle";
import type {
  Customer,
  CustomerTableMeta,
} from "@/features/customers/types/customer";
import {
  filterCustomersByStatus,
  getCustomerStatusOptions,
  type CustomerStatusFilter,
} from "@/features/customers/utils/customer-status-filter";
import { Button } from "@/shared/ui/atoms/button";
import { CountFilterGroup } from "@/shared/ui/molecules/count-filter-group";
import { useLostFocusFallback } from "@/shared/hooks/use-lost-focus-fallback";
import { useListTable } from "@/shared/hooks/use-list-table";

import {
  customerColumns,
  customerFeatures,
  getCustomerSearchText,
} from "./customer.columns";
import { CUSTOMER_LIST_HEADING_ID, focusCustomerListHeading } from "./customer-list-heading";

const ALPHABETICAL_ORDER = [{ id: "name", desc: false }];

type CustomerTableProps = {
  customers: Customer[];
  statusFilter: CustomerStatusFilter;
  onStatusFilterChange: (statusFilter: CustomerStatusFilter) => void;
  meta: CustomerTableMeta;
  isBusy: boolean;
};

/** Compact list: figures that filter, search and dense rows, one below the other. */
function CustomerTable({
  customers,
  statusFilter,
  onStatusFilterChange,
  meta,
  isBusy,
}: CustomerTableProps) {
  const filteredCustomers = useMemo(
    () => filterCustomersByStatus(customers, statusFilter),
    [customers, statusFilter],
  );
  const list = useListTable({
    features: customerFeatures,
    columns: customerColumns,
    data: filteredCustomers,
    getRowId: (row) => row.id,
    meta,
    getSearchText: getCustomerSearchText,
    filterKey: statusFilter,
    initialSorting: ALPHABETICAL_ORDER,
  });

  const lostFocusHandlers = useLostFocusFallback(focusCustomerListHeading);

  function handleShowAllButtonClick() {
    list.setSearch("");
    onStatusFilterChange("all");
  }

  return (
    <div {...lostFocusHandlers}>
      <ListDataTable
        list={list}
        title="Listado de clientes"
        rowLayout="rows"
        actions={<ListSortToggle table={list.table} columnId="name" />}
        summary={
          <CountFilterGroup
            label="Filtrar por estado"
            options={getCustomerStatusOptions(customers)}
            value={statusFilter}
            onValueChange={onStatusFilterChange}
          />
        }
        headingProps={{ id: CUSTOMER_LIST_HEADING_ID, tabIndex: -1 }}
        caption="Listado de clientes"
        search={{ label: "Buscar clientes", placeholder: "Buscar clientes…" }}
        empty={{
          title: "Sin resultados",
          description: list.hasSearch
            ? "No hay clientes que coincidan con la búsqueda y el estado elegidos."
            : "No hay clientes en este estado.",
          action: (
            <Button variant="outline" onClick={handleShowAllButtonClick}>
              Ver todos los clientes
            </Button>
          ),
        }}
        busy={isBusy}
      />
    </div>
  );
}

export { CustomerTable };
