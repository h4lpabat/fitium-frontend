import { getCustomerDisplayName, type Customer } from "@/features/customers";

/** Name of a customer as shown on the sales screens (display only, never to search or sort). */
export function getSaleCustomerDisplayName(customer: Customer): string {
  return getCustomerDisplayName(customer);
}

/** Phone, else email, of a customer for the pickers. */
export function getCustomerContact(customer: Customer): string {
  return customer.phone || customer.email || "Sin datos de contacto";
}
