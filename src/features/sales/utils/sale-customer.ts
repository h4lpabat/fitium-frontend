import { getCustomerFullName, type Customer } from "@/features/customers";
import { formatPersonName } from "@/shared/utils/display-text";

/** Name of a customer as shown on the sales screens (display only, never to search or sort). */
export function getSaleCustomerDisplayName(customer: Customer): string {
  return formatPersonName(getCustomerFullName(customer));
}

/** Phone, else email, of a customer for the pickers. */
export function getCustomerContact(customer: Customer): string {
  return customer.phone || customer.email || "Sin datos de contacto";
}
