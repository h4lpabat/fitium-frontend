import type { Customer } from "@/features/customers/types/customer";
import {
  formatPersonName,
  isPersonNameParticle,
} from "@/shared/utils/display-text";

type CustomerName = Pick<Customer, "firstName" | "lastName">;

/** Nombre visible del cliente: «Nombre Apellido», sin espacios sobrantes. */
export function getCustomerFullName(customer: CustomerName): string {
  return `${customer.firstName} ${customer.lastName}`.trim();
}

/**
 * Last name shown after a first name: "DE LA PEÑA" or "De la Peña" reads
 * "de la Peña", because its particle is now mid-name.
 */
function formatLastNameAfterFirstName(lastName: string) {
  const formattedLastName = formatPersonName(lastName);
  const [firstWord, ...otherWords] = formattedLastName.split(" ");

  if (otherWords.length === 0 || !isPersonNameParticle(firstWord)) {
    return formattedLastName;
  }

  return [firstWord.toLocaleLowerCase(), ...otherWords].join(" ");
}

/**
 * Customer name as shown on screen (display only, never to search, sort or
 * edit). Each part is formatted on its own, so "Juan" + "PÉREZ" reads
 * "Juan Pérez" while intentionally mixed words such as "McDonald" stay as typed.
 */
export function getCustomerDisplayName(customer: CustomerName): string {
  const formattedFirstName = formatPersonName(customer.firstName);

  if (!formattedFirstName) {
    return formatPersonName(customer.lastName);
  }

  return `${formattedFirstName} ${formatLastNameAfterFirstName(customer.lastName)}`.trim();
}

/** Route of the customer page (data, membership and sales). */
export function getCustomerDetailPath(customerId: string): string {
  return `/clientes/${encodeURIComponent(customerId)}`;
}

/** Iniciales para el avatar del cliente. */
export function getCustomerInitials(customer: CustomerName): string {
  const initials = `${customer.firstName.trim().charAt(0)}${customer.lastName
    .trim()
    .charAt(0)}`.toUpperCase();

  return initials || "?";
}
