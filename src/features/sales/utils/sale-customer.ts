import type { Customer } from "@/features/customers";

/** Phone, else email, of a customer for the pickers. */
export function getCustomerContact(customer: Customer): string {
  return customer.phone || customer.email || "Sin datos de contacto";
}
