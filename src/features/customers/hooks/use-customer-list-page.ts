import { useCallback, useMemo, useRef, useState } from "react";

import type { StatusToggleItem } from "@/shared/ui/organisms/status-toggle-dialog";
import { getCustomerErrorMessage } from "@/features/customers/api/customer.api";
import type {
  Customer,
  CustomerTableMeta,
} from "@/features/customers/types/customer";
import { getCustomerDisplayName } from "@/features/customers/utils/customer";
import type { CustomerStatusFilter } from "@/features/customers/utils/customer-status-filter";

import { useCustomersQuery } from "./use-customers-query";

export type CustomerDialog = "create" | "edit" | "status";

const LOAD_ERROR_FALLBACK = "Revisa tu conexión e inténtalo de nuevo.";

function getLoadErrorMessage(error: unknown) {
  return getCustomerErrorMessage(error, LOAD_ERROR_FALLBACK);
}

/** Estado de la página de clientes: listado, diálogo abierto y fila elegida. */
export function useCustomerListPage() {
  const customerQuery = useCustomersQuery();

  // Kept here so it survives a failed reload of the list.
  const [statusFilter, setStatusFilter] = useState<CustomerStatusFilter>("all");
  const [openDialog, setOpenDialog] = useState<CustomerDialog | null>(null);
  // Copia tomada al abrir: si la lista se recarga, el diálogo no cambia de texto.
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(
    null,
  );
  const rowTriggerRef = useRef<HTMLElement | null>(null);

  const openDialogForRow = useCallback(
    (dialog: "edit" | "status", customer: Customer, trigger: HTMLElement) => {
      rowTriggerRef.current = trigger;
      setSelectedCustomer(customer);
      setOpenDialog(dialog);
    },
    [],
  );

  const isStatusChangeDisabled = customerQuery.isFetching;

  const tableMeta = useMemo<CustomerTableMeta>(
    () => ({
      onEdit: (customer, trigger) =>
        openDialogForRow("edit", customer, trigger),
      onToggleStatus: (customer, trigger) =>
        openDialogForRow("status", customer, trigger),
      isStatusChangeDisabled,
    }),
    [openDialogForRow, isStatusChangeDisabled],
  );

  const statusItem = useMemo<StatusToggleItem | null>(
    () =>
      selectedCustomer
        ? {
            id: selectedCustomer.id,
            // Quoted so the shared sentence reads "el cliente «Juan de la Peña»".
            name: `«${getCustomerDisplayName(selectedCustomer)}»`,
            active: selectedCustomer.status,
          }
        : null,
    [selectedCustomer],
  );

  const openCreateDialog = () => setOpenDialog("create");
  const getDialogOpenChangeHandler =
    (dialog: CustomerDialog) => (isOpen: boolean) => {
      setOpenDialog(isOpen ? dialog : null);
    };
  const getRowTrigger = () => rowTriggerRef.current;

  return {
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
  };
}
