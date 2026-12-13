import type { Customer } from "@/features/customers/types/customer";
import { formatPersonName } from "@/shared/utils/display-text";

type CustomerName = Pick<Customer, "firstName" | "lastName">;

/** Nombre visible del cliente: «Nombre Apellido», sin espacios sobrantes. */
export function getCustomerFullName(customer: CustomerName): string {
  return `${customer.firstName} ${customer.lastName}`.trim();
}

/** Customer name as shown on screen (display only, never to search, sort or edit). */
export function getCustomerDisplayName(customer: CustomerName): string {
  return formatPersonName(getCustomerFullName(customer));
}

/** Iniciales para el avatar del cliente. */
export function getCustomerInitials(customer: CustomerName): string {
  const initials = `${customer.firstName.trim().charAt(0)}${customer.lastName
    .trim()
    .charAt(0)}`.toUpperCase();

  return initials || "?";
}
