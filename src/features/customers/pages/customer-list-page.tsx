import { Plus, Users } from "lucide-react";

import { PageHeader } from "@/shared/ui/atoms/page-header";
import { QueryStateView } from "@/shared/ui/organisms/query-state-view";
import { EmptyState } from "@/shared/ui/molecules/state-view";
import { Button } from "@/shared/ui";
import { CustomerFormDialog } from "@/features/customers/components/customer-form-dialog";
import { CUSTOMER_LIST_HEADING_ID } from "@/features/customers/components/customer-list-heading";
import { CustomerStats } from "@/features/customers/components/customer-stats";
import { CustomerStatusDialog } from "@/features/customers/components/customer-status-dialog";
import { CustomerTable } from "@/features/customers/components/customer-table";
import { useCustomerListPage } from "@/features/customers/hooks/use-customer-list-page";

function CustomerList() {
  const {
    customerQuery,
    openDialog,
    selectedCustomer,
    statusItem,
    tableMeta,
    openCreateDialog,
    getDialogOpenChangeHandler,
    getRowTrigger,
    getLoadErrorMessage,
  } = useCustomerListPage();

  return (
    <div className="space-y-8">
      <PageHeader
        title="Clientes"
        description="Consulta y gestiona los datos de contacto de tus clientes."
        action={
          <Button onClick={openCreateDialog}>
            <Plus />
            Nuevo cliente
          </Button>
        }
      />

      <QueryStateView
        query={customerQuery}
        loadingTitle="Cargando clientes"
        loadingDescription="Estamos consultando la lista de clientes registrados."
        errorTitle="No pudimos cargar los clientes"
        getErrorMessage={getLoadErrorMessage}
        focusTarget={CUSTOMER_LIST_HEADING_ID}
        isEmpty={(customers) => customers.length === 0}
        empty={
          <EmptyState
            icon={Users}
            title="Todavía no hay clientes"
            description="Registra tu primer cliente para empezar a organizar tus ventas y membresías."
            actions={
              <Button variant="outline" onClick={openCreateDialog}>
                <Plus aria-hidden="true" />
                Nuevo cliente
              </Button>
            }
          />
        }
      >
        {(customers, { isRefreshing }) => (
          <>
            <CustomerStats customers={customers} />
            <CustomerTable
              customers={customers}
              meta={tableMeta}
              isBusy={isRefreshing}
            />
          </>
        )}
      </QueryStateView>

      <CustomerFormDialog
        mode="create"
        open={openDialog === "create"}
        onOpenChange={getDialogOpenChangeHandler("create")}
      />

      <CustomerFormDialog
        mode="edit"
        open={openDialog === "edit"}
        onOpenChange={getDialogOpenChangeHandler("edit")}
        customer={selectedCustomer}
        returnFocusTo={getRowTrigger}
      />

      <CustomerStatusDialog
        open={openDialog === "status"}
        onOpenChange={getDialogOpenChangeHandler("status")}
        item={statusItem}
        returnFocusTo={getRowTrigger}
      />
    </div>
  );
}

export { CustomerList };
