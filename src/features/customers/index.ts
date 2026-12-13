// Public API of the customers feature: the only entry point other features may import.
export { getCustomerErrorMessage, isCustomerNotFoundError } from "./api/customer.api";
export { CustomerFormDialog } from "./components/customer-form-dialog";
export { CustomerMembershipStatusBadge } from "./components/customer-history-values";
export { useCustomerByIdQuery } from "./hooks/use-customer-by-id-query";
export { useCustomersQuery } from "./hooks/use-customers-query";
export {
  getCustomerDisplayName,
  getCustomerFullName,
  getCustomerInitials,
} from "./utils/customer";
export type { Customer } from "./types/customer";
