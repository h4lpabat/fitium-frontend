/** Query parameter with the customer the sale is for. */
export const SALE_CUSTOMER_PARAM = "cliente";

function withCustomer(path: string, customerId?: string | null): string {
  if (!customerId) return path;
  return `${path}?${new URLSearchParams({ [SALE_CUSTOMER_PARAM]: customerId })}`;
}

/** Route of the new sale screen, optionally for a customer already chosen. */
export function getNewSalePath(customerId?: string | null): string {
  return withCustomer("/ventas/nueva", customerId);
}

/** Route of the charge screen, optionally for a customer already chosen. */
export function getChargeSalePath(customerId?: string | null): string {
  return withCustomer("/ventas/nueva/cobrar", customerId);
}
