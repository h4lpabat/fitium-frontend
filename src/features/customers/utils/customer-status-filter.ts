import type { Customer } from "@/features/customers/types/customer";

export type CustomerStatusFilter = "all" | "active" | "inactive";

export function filterCustomersByStatus(
  customers: Customer[],
  statusFilter: CustomerStatusFilter,
): Customer[] {
  if (statusFilter === "all") return customers;
  return customers.filter(
    (customer) => customer.status === (statusFilter === "active"),
  );
}

/** The figures of the list, which are also its status filter. */
export function getCustomerStatusOptions(customers: readonly Customer[]) {
  const activeCount = customers.filter((customer) => customer.status).length;

  return [
    { value: "all", label: "Todos", count: customers.length },
    { value: "active", label: "Activos", count: activeCount },
    { value: "inactive", label: "Inactivos", count: customers.length - activeCount },
  ] as const;
}
