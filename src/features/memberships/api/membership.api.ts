import { getApiErrorMessage, http, type ApiResponse } from "@/shared/api/http";

import type { Membership, MembershipStatus } from "../types/membership";
import {
  parseMembershipsPageResponse,
  type MembershipsPage,
} from "./membership-response";

/** El backend limita `pageSize` a 100. */
const MEMBERSHIPS_PAGE_SIZE = 100;

export type MembershipListFilters = {
  customerId?: string;
  /** Not combinable with `activeOn` when CANCELLED (the backend answers 400). */
  status?: MembershipStatus;
  /** Calendar day `YYYY-MM-DD`: memberships covering it, never cancelled ones. */
  activeOn?: string;
  /** Calendar day `YYYY-MM-DD`: `endDate >= endDateFrom`, never cancelled ones. */
  endDateFrom?: string;
  page?: number;
  pageSize?: number;
};

/** Una página de membresías (`GET /memberships`). */
export async function getMemberships(
  filters: MembershipListFilters = {},
): Promise<MembershipsPage> {
  const response = await http.get<ApiResponse<unknown>>("/memberships", {
    params: filters,
  });

  return parseMembershipsPageResponse(response.data.data);
}

/**
 * Todas las membresías que cumplen los filtros. Se recorren las páginas porque
 * las pantallas filtran por plan (y por rango en «Por vencer») en el cliente;
 * el backend acepta `customerId`, estado efectivo y `activeOn`.
 *
 * The pages are offset-based: a sale made while paging shifts rows, so the
 * same membership can come back twice. They are deduplicated by `id`.
 */
export async function getAllMemberships(
  filters: Omit<MembershipListFilters, "page" | "pageSize"> = {},
): Promise<Membership[]> {
  const membershipsById = new Map<string, Membership>();
  let page = 1;

  while (true) {
    const membershipsPage = await getMemberships({
      ...filters,
      page,
      pageSize: MEMBERSHIPS_PAGE_SIZE,
    });
    for (const membership of membershipsPage.items) {
      membershipsById.set(membership.id, membership);
    }

    const lastPage = Math.ceil(
      membershipsPage.total / membershipsPage.pageSize,
    );

    if (membershipsPage.items.length === 0 || page >= lastPage) {
      return [...membershipsById.values()];
    }

    page += 1;
  }
}

export function getMembershipsErrorMessage(
  error: unknown,
  fallback = "No se pudieron cargar las membresías. Inténtalo de nuevo.",
): string {
  return getApiErrorMessage(error, fallback);
}
