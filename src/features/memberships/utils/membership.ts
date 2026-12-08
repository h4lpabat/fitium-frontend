import type { Customer } from "@/features/customers/types/customer";
import { getCustomerFullName } from "@/features/customers/utils/customer";
import type { MembershipPlan } from "@/features/membership-plans/types/membership-plan";

import type {
  Membership,
  MembershipListRow,
} from "../types/membership";

const CALENDAR_DAY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export const ALL_PLANS = "all";

export const EXPIRING_RANGE_OPTIONS = [3, 7, 15, 30] as const;

const calendarDayFormatter = new Intl.DateTimeFormat("es-ES", {
  day: "2-digit",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const collator = new Intl.Collator("es", { sensitivity: "base" });

function parseCalendarDay(value: string): Date | null {
  const match = CALENDAR_DAY_PATTERN.exec(value);

  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return date;
}

function toUtcCalendarDay(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

/** Serializa una fecha local como día de calendario `YYYY-MM-DD`. */
export function toCalendarDay(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

/** Suma días a un día de calendario. `null` si la fecha no es válida. */
export function addCalendarDays(
  value: string,
  days: number,
): string | null {
  const date = parseCalendarDay(value);

  if (!date) {
    return null;
  }

  date.setUTCDate(date.getUTCDate() + days);

  return toUtcCalendarDay(date);
}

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
  const date = shownDay ? parseCalendarDay(shownDay) : null;

  return date ? calendarDayFormatter.format(date) : null;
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
 * Membresías activas cuyo último día de acceso cae entre hoy y el final del
 * rango (ambos incluidos).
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
      lastAccessDay <= rangeEnd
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
