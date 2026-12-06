import { getApiErrorMessage, http, type ApiResponse } from "@/shared/api/http";
import type { Customer } from "@/features/customers/types/customer";
import type {
  CustomerHistory,
  CustomerMembership,
  CustomerMembershipStatus,
  CustomerSale,
  CustomerSaleStatus,
  CustomerSaleType,
} from "@/features/customers/types/customer-history";

export type { Customer };

export type CustomerPayload = {
  firstName: string;
  lastName: string;
  email?: string | null;
  phone?: string | null;
};

/** Lo que puede devolver el servidor: el listado agrega los campos opcionales. */
type RawCustomer = Partial<Customer> & { id: string; isActive?: boolean };

type RawCustomerMembership = {
  id: string;
  planName?: string | null;
  plan?: { name?: string | null } | null;
  startDate?: string | Date | null;
  endDate?: string | Date | null;
  status?: string;
};

type RawCustomerSale = {
  id: string;
  createdAt?: string | Date | null;
  paymentType?: string;
  total?: number | string | null;
  pendingBalance?: number | string | null;
  status?: string;
};

type RawCustomerHistory = {
  customer?: RawCustomer;
  pendingBalance?: number | string | null;
  currentMembership?: RawCustomerMembership | null;
  /** Algunos servidores devuelven todas las membresías en vez de solo la vigente. */
  memberships?: RawCustomerMembership[];
  sales?: RawCustomerSale[] | null;
};

/**
 * Normaliza la respuesta del servidor: el listado puede omitir `status` (y
 * usar `isActive`), y las altas/ediciones devuelven solo una parte del cliente.
 */
function normalizeCustomer(customer: RawCustomer): Customer {
  return {
    id: customer.id,
    firstName: customer.firstName ?? "",
    lastName: customer.lastName ?? "",
    email: customer.email ?? null,
    phone: customer.phone ?? null,
    status: customer.status ?? customer.isActive ?? true,
  };
}

export async function getCustomers(): Promise<Customer[]> {
  const response = await http.get<ApiResponse<RawCustomer[]>>("/customers");

  return response.data.data.map(normalizeCustomer);
}

export async function getCustomerById(id: string): Promise<Customer> {
  const response = await http.get<ApiResponse<RawCustomer>>(`/customers/${id}`);

  return normalizeCustomer(response.data.data);
}

function toIsoDate(value: string | Date | null | undefined): string {
  if (!value) {
    return "";
  }

  const date = value instanceof Date ? value : new Date(value);

  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

function toFiniteNumber(value: number | string | null | undefined): number {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);

    return Number.isFinite(parsed) ? parsed : 0;
  }

  return 0;
}

function normalizeMembershipStatus(
  value: string | undefined,
): CustomerMembershipStatus {
  const status = value?.toUpperCase();

  return status === "EXPIRED" || status === "CANCELLED" ? status : "ACTIVE";
}

function normalizePaymentType(value: string | undefined): CustomerSaleType {
  return value?.toUpperCase() === "INSTALLMENTS" ? "INSTALLMENTS" : "CASH";
}

function normalizeSaleStatus(value: string | undefined): CustomerSaleStatus {
  const status = value?.toUpperCase();

  return status === "PAID" || status === "CANCELLED" ? status : "PENDING";
}

function normalizeMembership(
  membership: RawCustomerMembership,
): CustomerMembership {
  return {
    id: membership.id,
    planName:
      membership.planName?.trim() ||
      membership.plan?.name?.trim() ||
      "Plan sin nombre",
    startDate: toIsoDate(membership.startDate),
    endDate: toIsoDate(membership.endDate),
    status: normalizeMembershipStatus(membership.status),
  };
}

function normalizeSale(sale: RawCustomerSale): CustomerSale {
  return {
    id: sale.id,
    createdAt: toIsoDate(sale.createdAt),
    paymentType: normalizePaymentType(sale.paymentType),
    total: toFiniteNumber(sale.total),
    pendingBalance: toFiniteNumber(sale.pendingBalance),
    status: normalizeSaleStatus(sale.status),
  };
}

function normalizeCustomerHistory(
  id: string,
  raw: RawCustomerHistory,
): CustomerHistory {
  const sales = (raw.sales ?? [])
    .map(normalizeSale)
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt));

  // Si el servidor no manda el total, se deduce de las ventas no canceladas.
  const pendingBalance =
    raw.pendingBalance !== null && raw.pendingBalance !== undefined
      ? toFiniteNumber(raw.pendingBalance)
      : sales.reduce(
          (total, sale) =>
            sale.status === "CANCELLED" ? total : total + sale.pendingBalance,
          0,
        );

  const currentMembership =
    raw.currentMembership === undefined
      ? ((raw.memberships ?? [])
          .map(normalizeMembership)
          .find((membership) => membership.status === "ACTIVE") ?? null)
      : raw.currentMembership
        ? normalizeMembership(raw.currentMembership)
        : null;

  return {
    customer: normalizeCustomer(raw.customer ?? { id }),
    pendingBalance,
    currentMembership,
    sales,
  };
}

/**
 * Historial del cliente: datos, saldo pendiente, membresía vigente y ventas.
 *
 * Contrato esperado: `GET /customers/:id/history` con
 * `{ customer, pendingBalance, currentMembership, sales }`.
 */
export async function getCustomerHistory(id: string): Promise<CustomerHistory> {
  const response = await http.get<ApiResponse<RawCustomerHistory>>(
    `/customers/${id}/history`,
  );

  return normalizeCustomerHistory(id, response.data.data);
}

export async function createCustomer(
  payload: CustomerPayload,
): Promise<Customer> {
  const response = await http.post<ApiResponse<RawCustomer>>(
    "/customers",
    payload,
  );

  return normalizeCustomer(response.data.data);
}

export async function editCustomer(
  id: string,
  payload: CustomerPayload,
): Promise<Customer> {
  const response = await http.patch<ApiResponse<RawCustomer>>(
    `/customers/${id}`,
    payload,
  );

  return normalizeCustomer(response.data.data);
}

export async function changeStatusCustomer(id: string): Promise<Customer> {
  const response = await http.patch<ApiResponse<RawCustomer>>(
    `/customers/change-status/${id}`,
  );

  return normalizeCustomer(response.data.data);
}

export function getCustomerErrorMessage(
  error: unknown,
  fallback = "No se pudo completar la operación. Inténtalo de nuevo.",
): string {
  return getApiErrorMessage(error, fallback);
}
