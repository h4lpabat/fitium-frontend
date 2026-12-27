import {
  getCustomerDisplayName,
  getCustomerFullName,
  type Customer,
} from "@/features/customers";
import type { MembershipPlan } from "@/features/membership-plans/types/membership-plan";
import {
  addCalendarDays,
  formatCalendarDay,
  parseCalendarDay,
} from "@/shared/utils/calendar-day";

import type {
  ExpiredRange,
  ExpiringRange,
  Membership,
  MembershipDirectoryFilters,
  MembershipListRow,
} from "../types/membership";

export const ALL_PLANS = "all";

/** Shown when a membership points to a customer that is not in the directory. */
const UNAVAILABLE_CUSTOMER_NAME = "Cliente no disponible";

export const EXPIRING_RANGE_OPTIONS = [3, 7, 15, 30] as const;
export const DEFAULT_EXPIRING_RANGE: ExpiringRange = 7;

export const EXPIRED_RANGE_OPTIONS: readonly ExpiredRange[] = [
  7, 15, 30, 90, 365,
];
export const DEFAULT_EXPIRED_RANGE: ExpiredRange = 30;

const DAY_MILLISECONDS = 24 * 60 * 60 * 1000;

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
 * Server filter of "Membresías vigentes": `activeOn` returns exactly the
 * memberships covering the queried day (`startDate <= day < endDate`, not
 * cancelled, sale not cancelled), for past, today and future days alike.
 * `status=ACTIVE` is not added: for day >= today it is redundant (a
 * membership covering that day ends after today), for a past day it would
 * drop the ones that expired since, and with a stale client "today" it
 * would drop rows the server already considers expired.
 */
export function getCurrentMembershipsRequestFilters(
  queriedDay: string,
): MembershipDirectoryFilters {
  return { activeOn: queriedDay };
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

/** Days since the last day with access; `null` if a date is invalid. */
export function getDaysSinceExpiration(
  endDate: string,
  today: string,
): number | null {
  const lastAccessDay = getLastAccessCalendarDay(endDate);
  const lastAccessDate = lastAccessDay ? parseCalendarDay(lastAccessDay) : null;
  const todayDate = parseCalendarDay(today);

  if (!lastAccessDate || !todayDate) {
    return null;
  }

  return Math.round(
    (todayDate.getTime() - lastAccessDate.getTime()) / DAY_MILLISECONDS,
  );
}

/**
 * Server filter of "Membresías vencidas": everything ending since the start
 * of the range. No status is sent, so renewals come too and the customers who
 * already renewed can be left out.
 */
export function getExpiredMembershipsRequestFilters(
  today: string,
  days: number,
): MembershipDirectoryFilters {
  // `endDate` is exclusive: the last day with access is the day before.
  return { endDateFrom: addCalendarDays(today, 1 - days) ?? today };
}

/**
 * Latest membership of each customer when it is already over and its last day
 * with access is within the last `days` days. A customer with a running or
 * scheduled membership is up to date, so they are not listed.
 */
export function filterExpiredMemberships(
  memberships: Membership[],
  today: string,
  days: number,
): Membership[] {
  const latestByCustomer = new Map<string, Membership>();

  for (const membership of memberships) {
    const latest = latestByCustomer.get(membership.customerId);

    if (
      membership.status !== "CANCELLED" &&
      (!latest || membership.endDate > latest.endDate)
    ) {
      latestByCustomer.set(membership.customerId, membership);
    }
  }

  return [...latestByCustomer.values()].filter((membership) => {
    const daysSinceExpiration = getDaysSinceExpiration(
      membership.endDate,
      today,
    );

    return (
      daysSinceExpiration !== null &&
      daysSinceExpiration >= 1 &&
      daysSinceExpiration <= days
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
        : UNAVAILABLE_CUSTOMER_NAME,
      customerDisplayName: customer
        ? getCustomerDisplayName(customer)
        : UNAVAILABLE_CUSTOMER_NAME,
      isCustomerFound: customer !== undefined,
      isCustomerInactive: customer?.status === false,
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
