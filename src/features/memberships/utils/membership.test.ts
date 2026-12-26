import { describe, expect, it } from "vitest";

import type { Customer } from "@/features/customers/types/customer";
import type { MembershipPlan } from "@/features/membership-plans/types/membership-plan";

import type { Membership } from "../types/membership";
import {
  buildMembershipRows,
  filterCurrentMemberships,
  filterExpiredMemberships,
  filterExpiringMemberships,
  formatMembershipCalendarDay,
  getCurrentMembershipsRequestFilters,
  getDaysSinceExpiration,
  getExpiredMembershipsRequestFilters,
  getLastAccessCalendarDay,
} from "./membership";

function membership(
  id: string,
  overrides: Partial<Membership> = {},
): Membership {
  return {
    id,
    customerId: "cus-1",
    planId: "plan-1",
    saleId: "sale-1",
    startDate: "2026-12-01",
    endDate: "2026-12-31",
    status: "ACTIVE",
    isCurrent: true,
    createdAt: null,
    ...overrides,
  };
}

const customer: Customer = {
  id: "cus-1",
  firstName: "Ana",
  lastName: "Torres",
  email: null,
  phone: "3001234567",
  status: true,
};

const plan: MembershipPlan = {
  id: "plan-1",
  name: "Mensual",
  price: 100_000,
  status: true,
  durationDays: 30,
  durationMonths: 1,
};

describe("fechas de membresía", () => {
  it("muestra el último día de acceso de un vencimiento exclusivo", () => {
    expect(getLastAccessCalendarDay("2026-12-09")).toBe("2026-12-08");
    expect(formatMembershipCalendarDay("2026-12-09", true)).toBe(
      "08 de diciembre de 2026",
    );
    expect(formatMembershipCalendarDay("2026-12-31")).toBe(
      "31 de diciembre de 2026",
    );
  });
});

describe("filtros de membresías", () => {
  it("solo incluye membresías que cubren la fecha consultada", () => {
    const memberships = [
      membership("covers"),
      membership("ends-that-day", { endDate: "2026-12-08" }),
      membership("starts-later", { startDate: "2026-12-09" }),
      membership("cancelled", { status: "CANCELLED" }),
      membership("other-plan", { planId: "plan-2" }),
    ];

    expect(filterCurrentMemberships(memberships, "2026-12-08")).toEqual([
      memberships[0],
      memberships[4],
    ]);
    expect(
      filterCurrentMemberships(memberships, "2026-12-08", "plan-1"),
    ).toEqual([memberships[0]]);
  });

  it("encuentra los vencimientos del rango, con ambos extremos incluidos", () => {
    // One customer per membership: same-customer rows would be renewals.
    const memberships = [
      membership("due-today", { customerId: "cus-1", endDate: "2026-12-09" }),
      membership("due-last-day", {
        customerId: "cus-2",
        endDate: "2026-12-12",
      }),
      membership("due-outside", {
        customerId: "cus-3",
        endDate: "2026-12-13",
      }),
      membership("already-expired", {
        customerId: "cus-4",
        endDate: "2026-12-08",
      }),
      membership("future", {
        customerId: "cus-5",
        startDate: "2026-12-09",
        endDate: "2026-12-10",
      }),
      membership("cancelled", {
        customerId: "cus-6",
        endDate: "2026-12-10",
        status: "CANCELLED",
      }),
    ];

    expect(
      filterExpiringMemberships(memberships, "2026-12-08", 3),
    ).toEqual([memberships[0], memberships[1]]);
  });
});

describe("expiring memberships with renewals", () => {
  it("skips a membership whose customer already bought the next one", () => {
    const memberships = [
      membership("renewed-current", {
        customerId: "cus-renewed",
        endDate: "2026-12-10",
      }),
      // Chained renewal: starts on the current endDate, so it is in the future.
      membership("renewed-next", {
        customerId: "cus-renewed",
        startDate: "2026-12-10",
        endDate: "2027-01-10",
      }),
      membership("not-renewed", {
        customerId: "cus-alone",
        endDate: "2026-12-10",
      }),
    ];

    expect(
      filterExpiringMemberships(memberships, "2026-12-08", 7).map(
        (expiring) => expiring.id,
      ),
    ).toEqual(["not-renewed"]);
  });

  it("still lists it when the renewal was cancelled, belongs to someone else or leaves a gap", () => {
    const memberships = [
      membership("cancelled-renewal-current", {
        customerId: "cus-a",
        endDate: "2026-12-10",
      }),
      membership("cancelled-renewal-next", {
        customerId: "cus-a",
        startDate: "2026-12-10",
        endDate: "2027-01-10",
        status: "CANCELLED",
      }),
      membership("other-customer-current", {
        customerId: "cus-b",
        endDate: "2026-12-10",
      }),
      membership("other-customer-next", {
        customerId: "cus-c",
        startDate: "2026-12-10",
        endDate: "2027-01-10",
      }),
      membership("gap-current", {
        customerId: "cus-d",
        endDate: "2026-12-10",
      }),
      membership("gap-next", {
        customerId: "cus-d",
        startDate: "2026-12-11",
        endDate: "2027-01-11",
      }),
    ];

    expect(
      filterExpiringMemberships(memberships, "2026-12-08", 7).map(
        (expiring) => expiring.id,
      ),
    ).toEqual([
      "cancelled-renewal-current",
      "other-customer-current",
      "gap-current",
    ]);
  });
});

describe("current memberships server filter", () => {
  it.each([
    ["a past day", "2026-12-01"],
    ["today", "2026-12-07"],
    ["a future day", "2027-01-15"],
  ])("asks the server only for the memberships covering %s", (_label, day) => {
    expect(getCurrentMembershipsRequestFilters(day)).toEqual({
      activeOn: day,
    });
  });
});

describe("filas de membresías", () => {
  it("resuelve cliente, teléfono y plan", () => {
    const rows = buildMembershipRows(
      [membership("membership-1")],
      [customer],
      [plan],
    );

    expect(rows).toEqual([
      {
        id: "membership-1",
        customerId: "cus-1",
        customerName: "Ana Torres",
        customerDisplayName: "Ana Torres",
        isCustomerFound: true,
        isCustomerInactive: false,
        customerPhone: "3001234567",
        planName: "Mensual",
        startDate: "2026-12-01",
        endDate: "2026-12-31",
      },
    ]);
  });

  it("usa textos de respaldo si falta el cliente o el plan", () => {
    const rows = buildMembershipRows(
      [membership("membership-1", { customerId: "missing", planId: "gone" })],
      [],
      [],
    );

    expect(rows[0]).toMatchObject({
      customerName: "Cliente no disponible",
      customerDisplayName: "Cliente no disponible",
      isCustomerFound: false,
      customerPhone: null,
      planName: "Plan no disponible",
    });
  });
});

describe("filterExpiredMemberships", () => {
  const today = "2026-12-07";

  function getExpiredIds(memberships: Membership[], days = 7) {
    return filterExpiredMemberships(memberships, today, days).map(
      (expiredMembership) => expiredMembership.id,
    );
  }

  it("includes both ends of the range and nothing outside it", () => {
    const memberships = [
      membership("still-valid", { customerId: "a", endDate: "2026-12-08" }),
      membership("yesterday", { customerId: "b", endDate: "2026-12-07" }),
      membership("oldest", { customerId: "c", endDate: "2026-12-01" }),
      membership("too-old", { customerId: "d", endDate: "2026-11-30" }),
    ];

    expect(getExpiredIds(memberships)).toEqual(["yesterday", "oldest"]);
  });

  it("leaves out customers who renewed, even after a gap", () => {
    expect(
      getExpiredIds([
        membership("expired", { endDate: "2026-12-02", status: "EXPIRED" }),
        membership("renewed", {
          startDate: "2026-12-05",
          endDate: "2027-01-05",
        }),
      ]),
    ).toEqual([]);
  });

  it("lists each customer once, with their latest membership", () => {
    expect(
      getExpiredIds([
        membership("older", { endDate: "2026-12-02", status: "EXPIRED" }),
        membership("latest", { endDate: "2026-12-05", status: "EXPIRED" }),
      ]),
    ).toEqual(["latest"]);
  });

  it("ignores cancelled renewals", () => {
    expect(
      getExpiredIds([
        membership("expired", { endDate: "2026-12-02", status: "EXPIRED" }),
        membership("cancelled", { endDate: "2027-01-05", status: "CANCELLED" }),
      ]),
    ).toEqual(["expired"]);
  });
});

describe("expired membership dates", () => {
  it("asks the server from the first exclusive end date of the range", () => {
    expect(getExpiredMembershipsRequestFilters("2026-12-07", 7)).toEqual({
      endDateFrom: "2026-12-01",
    });
  });

  it("counts the days since the last day with access", () => {
    expect(getDaysSinceExpiration("2026-12-07", "2026-12-07")).toBe(1);
    expect(getDaysSinceExpiration("2026-11-30", "2026-12-07")).toBe(8);
    expect(getDaysSinceExpiration("invalid", "2026-12-07")).toBeNull();
  });
});
