import { describe, expect, it } from "vitest";

import type { Customer } from "@/features/customers/types/customer";
import type { MembershipPlan } from "@/features/membership-plans/types/membership-plan";

import type { Membership } from "../types/membership";
import {
  buildMembershipRows,
  filterCurrentMemberships,
  filterExpiringMemberships,
  formatMembershipCalendarDay,
  getCurrentMembershipsRequestFilters,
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
    const memberships = [
      membership("due-today", { endDate: "2026-12-09" }),
      membership("due-last-day", { endDate: "2026-12-12" }),
      membership("due-outside", { endDate: "2026-12-13" }),
      membership("already-expired", { endDate: "2026-12-08" }),
      membership("future", {
        startDate: "2026-12-09",
        endDate: "2026-12-10",
      }),
      membership("cancelled", {
        endDate: "2026-12-10",
        status: "CANCELLED",
      }),
    ];

    expect(
      filterExpiringMemberships(memberships, "2026-12-08", 3),
    ).toEqual([memberships[0], memberships[1]]);
  });
});

describe("filtro de servidor de «Membresías vigentes»", () => {
  it("pide solo ACTIVE para hoy o una fecha futura", () => {
    expect(getCurrentMembershipsRequestFilters("2026-12-07", "2026-12-07")).toEqual(
      { status: "ACTIVE" },
    );
    expect(getCurrentMembershipsRequestFilters("2027-01-15", "2026-12-07")).toEqual(
      { status: "ACTIVE" },
    );
  });

  it("para una fecha pasada pide todas: las de entonces ya pueden estar vencidas", () => {
    expect(getCurrentMembershipsRequestFilters("2026-12-06", "2026-12-07")).toEqual(
      {},
    );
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
      customerPhone: null,
      planName: "Plan no disponible",
    });
  });
});
