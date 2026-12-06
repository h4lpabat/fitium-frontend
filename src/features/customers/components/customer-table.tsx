import { ListDataTable } from "@/shared/ui/organisms/list-data-table";
import type {
  Customer,
  CustomerTableMeta,
} from "@/features/customers/types/customer";
import { useListTable } from "@/shared/hooks/use-list-table";

import {
  customerColumns,
  customerFeatures,
  getCustomerSearchText,
} from "./customer.columns";
import { CUSTOMER_LIST_HEADING_ID } from "./customer-list-heading";

type CustomerTableProps = {
  customers: Customer[];
  meta: CustomerTableMeta;
  isBusy: boolean;
};

function CustomerTable({ customers, meta, isBusy }: CustomerTableProps) {
  const list = useListTable({
    features: customerFeatures,
    columns: customerColumns,
    data: customers,
    getRowId: (row) => row.id,
    meta,
    getSearchText: getCustomerSearchText,
  });

  return (
    <ListDataTable
      list={list}
      title="Listado de clientes"
      description="Gestiona los datos de contacto de los clientes registrados."
      headingProps={{ id: CUSTOMER_LIST_HEADING_ID, tabIndex: -1 }}
      caption="Listado de clientes"
      search={{ label: "Buscar clientes", placeholder: "Buscar clientes…" }}
      empty={
        list.hasSearch
          ? {
              title: "Sin resultados",
              description: "No hay clientes que coincidan con la búsqueda.",
            }
          : {
              title: "Sin clientes",
              description: "No hay clientes para mostrar.",
            }
      }
      busy={isBusy}
    />
  );
}

export { CustomerTable };
