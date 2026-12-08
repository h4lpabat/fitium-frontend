import type { Customer } from "@/features/customers/types/customer";
import type { MembershipPlan } from "@/features/membership-plans/types/membership-plan";
import { addCalendarDays } from "@/shared/utils/calendar-day";

import type { Membership } from "../types/membership";

/**
 * 22:00 of December 7 in Bogota, already December 8 in UTC. A page that used
 * the machine time zone instead of Bogota would show the wrong "today" when
 * the suite runs with TZ=UTC.
 */
export const FAKE_NOW = new Date("2026-12-08T03:00:00Z");

/** Bogota calendar day of `FAKE_NOW`. */
export const BUSINESS_TODAY = "2026-12-07";

export function shiftBusinessDays(days: number): string {
  return addCalendarDays(BUSINESS_TODAY, days) ?? BUSINESS_TODAY;
}

export const testCustomers: Customer[] = [
  {
    id: "cus-ana",
    firstName: "Ana",
    lastName: "Torres",
    email: null,
    phone: "3001112233",
    status: true,
  },
  {
    id: "cus-beto",
    firstName: "Beto",
    lastName: "Ramírez",
    email: null,
    phone: "3104445566",
    status: true,
  },
  {
    id: "cus-carol",
    firstName: "Carol",
    lastName: "Gómez",
    email: null,
    phone: null,
    status: true,
  },
  {
    id: "cus-diana",
    firstName: "Diana",
    lastName: "Pardo",
    email: null,
    phone: "3207778899",
    status: true,
  },
];

export const testPlans: MembershipPlan[] = [
  {
    id: "plan-mensual",
    name: "Mensual",
    price: 100_000,
    status: true,
    durationDays: 30,
    durationMonths: 1,
  },
  {
    id: "plan-anual",
    name: "Anual",
    price: 900_000,
    status: true,
    durationDays: 365,
    durationMonths: 12,
  },
];

export function buildTestMembership(
  id: string,
  overrides: Partial<Membership> = {},
): Membership {
  return {
    id,
    customerId: "cus-ana",
    planId: "plan-mensual",
    saleId: "sale-1",
    startDate: shiftBusinessDays(-10),
    endDate: shiftBusinessDays(10),
    status: "ACTIVE",
    isCurrent: true,
    createdAt: null,
    ...overrides,
  };
}
