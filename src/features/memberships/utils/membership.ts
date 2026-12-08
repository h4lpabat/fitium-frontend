import type { Customer } from "@/features/customers/types/customer";
import { getCustomerFullName } from "@/features/customers/utils/customer";
import type { MembershipPlan } from "@/features/membership-plans/types/membership-plan";
import { addCalendarDays, formatCalendarDay } from "@/shared/utils/calendar-day";

import type {
  Membership,
  MembershipDirectoryFilters,
  MembershipListRow,
} from "../types/membership";

export const ALL_PLANS = "all";

export const EXPIRING_RANGE_OPTIONS = [3, 7, 15, 30] as const;

const collator = new Intl.Collator("es", { sensitivity: "base" });

/**
 * Último día con acceso. El servidor devuelve `endDate` como día exclusivo,
 * así que la membresía vence el día anterior.
 */
export function getLastAccessCalendarDay(endDate: string): string | null {
  return addCalendarDays(endDate, -1);
}

/** Día de membresía formateado; `null` si no es una fecha válida. */
export function formatMembershipCalendarDay(
  value: string,
  isExclusiveEnd = false,
): string | null {
  const shownDay = isExclusiveEnd ? getLastAccessCalendarDay(value) : value;

  return shownDay ? formatCalendarDay(shownDay) : null;
}

/** Membresías que cubren el día consultado y no están canceladas. */
export function filterCurrentMemberships(
  memberships: Membership[],
  day: string,
  planId = ALL_PLANS,
): Membership[] {
  return memberships.filter(
    (membership) =>
      membership.status !== "CANCELLED" &&
      membership.startDate <= day &&
      membership.endDate > day &&
      (planId === ALL_PLANS || membership.planId === planId),
  );
}

/**
 * Filtro de servidor de «Membresías vigentes». Una membresía que cubre hoy o
 * un día futuro tiene `endDate` posterior a hoy, así que su estado efectivo es
 * ACTIVE. Para un día pasado hacen falta también las ya vencidas.
 */
export function getCurrentMembershipsRequestFilters(
  queriedDay: string,
  businessToday: string,
): MembershipDirectoryFilters {
  return queriedDay >= businessToday ? { status: "ACTIVE" } : {};
}

/**
 * `true` if the same customer already has a non-cancelled membership that
 * continues this one without a gap (the backend chains a renewal to start on
 * the current `endDate`). Renewals start in the future, so they are looked up
 * in the full list even though they are not listed themselves.
 */
function hasRenewal(membership: Membership, memberships: Membership[]) {
  return memberships.some(
    (candidate) =>
      candidate.id !== membership.id &&
      candidate.customerId === membership.customerId &&
      candidate.status !== "CANCELLED" &&
      candidate.startDate <= membership.endDate &&
      candidate.endDate > membership.endDate,
  );
}

/**
 * Membresías activas cuyo último día de acceso cae entre hoy y el final del
 * rango (ambos incluidos), salvo las que el cliente ya renovó.
 */
export function filterExpiringMemberships(
  memberships: Membership[],
  today: string,
  days: number,
): Membership[] {
  const rangeEnd = addCalendarDays(today, days);

  if (!rangeEnd) {
    return [];
  }

  return memberships.filter((membership) => {
    if (
      membership.status === "CANCELLED" ||
      membership.startDate > today
    ) {
      return false;
    }

    const lastAccessDay = getLastAccessCalendarDay(membership.endDate);

    return (
      lastAccessDay !== null &&
      lastAccessDay >= today &&
      lastAccessDay <= rangeEnd &&
      !hasRenewal(membership, memberships)
    );
  });
}

/** Resuelve nombres y teléfono de las membresías a partir de sus catálogos. */
export function buildMembershipRows(
  memberships: Membership[],
  customers: Customer[],
  plans: MembershipPlan[],
): MembershipListRow[] {
  const customersById = new Map(
    customers.map((customer) => [customer.id, customer]),
  );
  const plansById = new Map(plans.map((plan) => [plan.id, plan]));

  return memberships.map((membership) => {
    const customer = customersById.get(membership.customerId);
    const plan = plansById.get(membership.planId);

    return {
      id: membership.id,
      customerId: membership.customerId,
      customerName: customer
        ? getCustomerFullName(customer)
        : "Cliente no disponible",
      customerPhone: customer?.phone ?? null,
      planName: plan?.name ?? "Plan no disponible",
      startDate: membership.startDate,
      endDate: membership.endDate,
    };
  });
}

/** Orden alfabético de planes para el selector. */
export function comparePlanNames(
  first: MembershipPlan,
  second: MembershipPlan,
): number {
  return collator.compare(first.name, second.name);
}
