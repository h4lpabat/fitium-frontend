import { queryKeys } from "@/shared/api/query-keys";
import {
  changeStatusCustomer,
  getCustomerById,
  getCustomerErrorMessage,
} from "@/features/customers/api/customer.api";
import { isNotFoundError } from "@/shared/hooks/use-safe-status-toggle";

/** Estado real en el servidor antes de cambiarlo; `null` si ya no existe. */
async function getCustomerCurrentStatus(id: string): Promise<boolean | null> {
  try {
    const customer = await getCustomerById(id);
    return customer.status;
  } catch (error) {
    if (isNotFoundError(error)) {
      return null;
    }
    throw error;
  }
}

const CUSTOMER_STATUS_TOGGLE_OPTIONS = {
  queryKey: queryKeys.customers.all,
  getCurrentStatus: getCustomerCurrentStatus,
  toggleStatus: changeStatusCustomer,
  getErrorMessage: getCustomerErrorMessage,
};

/** Conexión con el servidor que necesita `StatusToggleDialog` para clientes. */
export function useCustomerStatusToggle() {
  return CUSTOMER_STATUS_TOGGLE_OPTIONS;
}
