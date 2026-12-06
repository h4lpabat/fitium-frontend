import { queryKeys } from "@/shared/api/query-keys";
import {
  changeStatusCustomer,
  getCustomerById,
  getCustomerErrorMessage,
} from "@/features/customers/api/customer.api";
import { isNotFoundError } from "@/shared/hooks/use-safe-status-toggle";

/**
 * Status read right before sending, per customer. The shared safe toggle only
 * sends when that read matches what the user saw, so the target state is its
 * opposite. Each read is used once.
 */
const statusReadBeforeChange = new Map<string, boolean>();

/** Real status on the server before changing it; `null` if it no longer exists. */
async function getCustomerCurrentStatus(id: string): Promise<boolean | null> {
  statusReadBeforeChange.delete(id);
  try {
    const customer = await getCustomerById(id);
    statusReadBeforeChange.set(id, customer.status);
    return customer.status;
  } catch (error) {
    if (isNotFoundError(error)) {
      return null;
    }
    throw error;
  }
}

/** Sends the explicit target state (idempotent), never a blind flip. */
async function setCustomerOppositeStatus(id: string) {
  const currentStatus = statusReadBeforeChange.get(id);
  statusReadBeforeChange.delete(id);

  if (currentStatus === undefined) {
    throw new Error(
      "No se pudo confirmar el estado actual del cliente. Inténtalo de nuevo.",
    );
  }

  return changeStatusCustomer(id, !currentStatus);
}

const CUSTOMER_STATUS_TOGGLE_OPTIONS = {
  queryKey: queryKeys.customers.all,
  getCurrentStatus: getCustomerCurrentStatus,
  toggleStatus: setCustomerOppositeStatus,
  getErrorMessage: getCustomerErrorMessage,
};

/** Server connection that `StatusToggleDialog` needs for customers. */
export function useCustomerStatusToggle() {
  return CUSTOMER_STATUS_TOGGLE_OPTIONS;
}
