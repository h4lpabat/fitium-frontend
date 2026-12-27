import { Plus, Users } from "lucide-react";

import { PageHeader } from "@/shared/ui/atoms/page-header";
import { QueryStateView } from "@/shared/ui/organisms/query-state-view";
import { EmptyState } from "@/shared/ui/molecules/state-view";
import { Button } from "@/shared/ui";
import { CustomerFormDialog } from "@/features/customers/components/customer-form-dialog";
import { CUSTOMER_LIST_HEADING_ID } from "@/features/customers/components/customer-list-heading";
import { CustomerStatusDialog } from "@/features/customers/components/customer-status-dialog";
import { CustomerTable } from "@/features/customers/components/customer-table";
import { useCustomerListPage } from "@/features/customers/hooks/use-customer-list-page";

function CustomerList() {
  const {
    customerQuery,
    statusFilter,
    setStatusFilter,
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
    <div className="space-y-4">
      <PageHeader
        title="Clientes"
        isCompact
        action={
          <Button size="sm" onClick={openCreateDialog}>
            <Plus aria-hidden="true" />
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
          <CustomerTable
            customers={customers}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            meta={tableMeta}
            isBusy={isRefreshing}
          />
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
