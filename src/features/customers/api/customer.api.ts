import axios from "axios";

import { getApiErrorMessage, http, type ApiResponse } from "@/shared/api/http";
import type { Customer } from "@/features/customers/types/customer";
import type { CustomerHistory } from "@/features/customers/types/customer-history";

import {
  parseCustomerHistoryResponse,
  parseCustomerListResponse,
  parseCustomerResponse,
} from "./customer-response";

export type { Customer };

export type CustomerPayload = {
  firstName: string;
  lastName: string;
  email?: string | null;
  phone?: string | null;
};

/**
 * Every response is validated against the agreed contract: a missing or
 * malformed field throws (error state) instead of being filled with a guess.
 */
export async function getCustomers(): Promise<Customer[]> {
  const response = await http.get<ApiResponse<unknown>>("/customers");

  return parseCustomerListResponse(response.data.data);
}

export async function getCustomerById(id: string): Promise<Customer> {
  const response = await http.get<ApiResponse<unknown>>(`/customers/${id}`);

  return parseCustomerResponse(response.data.data);
}

/**
 * Customer history: data, pending balance, current membership and sales
 * (`GET /customers/:id/history`).
 */
export async function getCustomerHistory(id: string): Promise<CustomerHistory> {
  const response = await http.get<ApiResponse<unknown>>(
    `/customers/${id}/history`,
  );

  return parseCustomerHistoryResponse(response.data.data);
}

export async function createCustomer(
  payload: CustomerPayload,
): Promise<Customer> {
  const response = await http.post<ApiResponse<unknown>>(
    "/customers",
    payload,
  );

  return parseCustomerResponse(response.data.data);
}

export async function editCustomer(
  id: string,
  payload: CustomerPayload,
): Promise<Customer> {
  const response = await http.patch<ApiResponse<unknown>>(
    `/customers/${id}`,
    payload,
  );

  return parseCustomerResponse(response.data.data);
}

/**
 * Sets the customer to `targetStatus` (idempotent on the server: if it is
 * already in that state nothing changes).
 */
export async function changeStatusCustomer(
  id: string,
  targetStatus: boolean,
): Promise<Customer> {
  const response = await http.patch<ApiResponse<unknown>>(
    `/customers/change-status/${id}`,
    { status: targetStatus },
  );

  return parseCustomerResponse(response.data.data);
}

/** `true` when the server says the customer does not exist (404). */
export function isCustomerNotFoundError(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 404;
}

export function getCustomerErrorMessage(
  error: unknown,
  fallback = "No se pudo completar la operación. Inténtalo de nuevo.",
): string {
  return getApiErrorMessage(error, fallback);
}
