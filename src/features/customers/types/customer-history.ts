import type { Customer } from "@/features/customers/types/customer";

export type CustomerMembershipStatus = "ACTIVE" | "EXPIRED" | "CANCELLED";

export type CustomerSaleStatus = "PAID" | "PENDING" | "CANCELLED";

export type CustomerSaleType = "CASH" | "INSTALLMENTS";

export type CustomerMembership = {
  id: string;
  planName: string;
  /** Fecha ISO 8601. */
  startDate: string;
  /** Fecha ISO 8601. */
  endDate: string;
  status: CustomerMembershipStatus;
};

export type CustomerSale = {
  id: string;
  saleNumber: number;
  /** Fecha ISO 8601. */
  createdAt: string;
  paymentType: CustomerSaleType;
  total: number;
  pendingBalance: number;
  status: CustomerSaleStatus;
};

/**
 * Respuesta agregada de `GET /customers/:id/history`: todo lo que necesita la
 * página de historial en una sola consulta.
 */
export type CustomerHistory = {
  customer: Customer;
  pendingBalance: number;
  currentMembership: CustomerMembership | null;
  sales: CustomerSale[];
};
