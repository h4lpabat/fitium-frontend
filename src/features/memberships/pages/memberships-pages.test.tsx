import { screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Customer } from "@/features/customers/types/customer";
import type { MembershipPlan } from "@/features/membership-plans/types/membership-plan";
import { renderWithProviders } from "@/shared/test/render";

import type { Membership } from "../types/membership";
import {
  addCalendarDays,
  localDateToCalendarDay,
} from "@/shared/utils/calendar-day";

import { formatMembershipCalendarDay } from "../utils/membership";
import { CurrentMembershipsPage } from "./current-memberships-page";
import { ExpiringMembershipsPage } from "./expiring-memberships-page";

const { getAllMemberships, getCustomers, getMembershipPlans } = vi.hoisted(
  () => ({
    getAllMemberships: vi.fn(),
    getCustomers: vi.fn(),
    getMembershipPlans: vi.fn(),
  }),
);

vi.mock("@/features/memberships/api/membership.api", async (importOriginal) => {
  const original =
    await importOriginal<
      typeof import("@/features/memberships/api/membership.api")
    >();

  return { ...original, getAllMemberships };
});

vi.mock("@/features/customers/api/customer.api", async (importOriginal) => {
  const original =
    await importOriginal<
      typeof import("@/features/customers/api/customer.api")
    >();

  return { ...original, getCustomers };
});

vi.mock(
  "@/features/membership-plans/api/membership-plan.api",
  async (importOriginal) => {
    const original =
      await importOriginal<
        typeof import("@/features/membership-plans/api/membership-plan.api")
      >();

    return { ...original, getMembershipPlans };
  },
);

const customers: Customer[] = [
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

const plans: MembershipPlan[] = [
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

let today = "";

function shift(days: number) {
  return addCalendarDays(today, days) ?? today;
}

function membership(
  id: string,
  overrides: Partial<Membership> = {},
): Membership {
  return {
    id,
    customerId: "cus-ana",
    planId: "plan-mensual",
    saleId: "sale-1",
    startDate: shift(-10),
    endDate: shift(10),
    status: "ACTIVE",
    isCurrent: true,
    createdAt: null,
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  today = localDateToCalendarDay(new Date());
  getCustomers.mockResolvedValue(customers);
  getMembershipPlans.mockResolvedValue(plans);
});

describe("CurrentMembershipsPage", () => {
  it("muestra las vigentes con cliente, plan, inicio y vence, y filtra por plan", async () => {
    getAllMemberships.mockResolvedValue([
      membership("membership-ana", {
        customerId: "cus-ana",
        startDate: shift(-10),
        endDate: shift(6),
      }),
      membership("membership-beto", {
        customerId: "cus-beto",
        planId: "plan-anual",
        startDate: shift(-20),
        endDate: shift(40),
      }),
      membership("membership-expired", {
        customerId: "cus-carol",
        startDate: shift(-20),
        endDate: shift(-1),
        status: "EXPIRED",
        isCurrent: false,
      }),
      membership("membership-future", {
        customerId: "cus-diana",
        startDate: shift(1),
        endDate: shift(30),
        isCurrent: false,
      }),
      membership("membership-cancelled", {
        customerId: "cus-carol",
        status: "CANCELLED",
      }),
    ]);

    const { user } = renderWithProviders(<CurrentMembershipsPage />);

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Membresías vigentes",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Ver membresías por vencer" }),
    ).toHaveAttribute("href", "/membresias/por-vencer");

    const table = await screen.findByRole("table", {
      name: "Membresías vigentes en la fecha consultada",
    });

    expect(
      within(table).getByRole("columnheader", { name: "Cliente" }),
    ).toBeInTheDocument();
    expect(
      within(table).getByRole("columnheader", { name: "Plan" }),
    ).toBeInTheDocument();
    expect(
      within(table).getByRole("columnheader", { name: "Inicio" }),
    ).toBeInTheDocument();
    expect(
      within(table).getByRole("columnheader", { name: "Vence" }),
    ).toBeInTheDocument();

    expect(within(table).getByText("Ana Torres")).toBeInTheDocument();
    expect(within(table).getByText("Beto Ramírez")).toBeInTheDocument();
    expect(
      within(table).queryByText("Carol Gómez"),
    ).not.toBeInTheDocument();
    expect(
      within(table).queryByText("Diana Pardo"),
    ).not.toBeInTheDocument();
    expect(within(table).getByText("Mensual")).toBeInTheDocument();
    expect(
      within(table).getByText(
        formatMembershipCalendarDay(shift(6), true) ?? "",
      ),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("combobox", { name: "Filtrar por plan" }),
    );
    await user.click(await screen.findByRole("option", { name: "Mensual" }));

    expect(within(table).getByText("Beto Ramírez")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Consultar" }));

    await waitFor(() =>
      expect(
        within(table).queryByText("Beto Ramírez"),
      ).not.toBeInTheDocument(),
    );
    expect(within(table).getByText("Ana Torres")).toBeInTheDocument();
  });

  it("muestra el vacío cuando no hay membresías vigentes en la fecha", async () => {
    getAllMemberships.mockResolvedValue([
      membership("membership-expired", {
        customerId: "cus-carol",
        startDate: shift(-20),
        endDate: shift(-1),
        status: "EXPIRED",
        isCurrent: false,
      }),
    ]);

    renderWithProviders(<CurrentMembershipsPage />);

    expect(
      await screen.findByText("No hay membresías vigentes en esa fecha", {
        selector: "[data-slot='empty-title']",
      }),
    ).toBeInTheDocument();
  });
});

describe("ExpiringMembershipsPage", () => {
  it("muestra el rango de 7 días por defecto, el teléfono y el enlace a la ficha", async () => {
    getAllMemberships.mockResolvedValue([
      membership("membership-ana", {
        customerId: "cus-ana",
        startDate: shift(-10),
        endDate: shift(6),
      }),
      membership("membership-beto", {
        customerId: "cus-beto",
        startDate: shift(-10),
        endDate: shift(11),
      }),
      membership("membership-long", {
        customerId: "cus-diana",
        startDate: shift(-10),
        endDate: shift(21),
      }),
    ]);

    renderWithProviders(<ExpiringMembershipsPage />);

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Membresías por vencer",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Volver a vigentes" }),
    ).toHaveAttribute("href", "/membresias/vigentes");

    const table = await screen.findByRole("table", {
      name: "Membresías activas que vencen en el rango seleccionado",
    });

    expect(screen.getByRole("radio", { name: "7 días" })).toBeChecked();

    expect(
      within(table).getByRole("columnheader", { name: "Teléfono" }),
    ).toBeInTheDocument();
    expect(
      within(table).getByRole("columnheader", { name: "Acciones" }),
    ).toBeInTheDocument();
    expect(within(table).getByText("Ana Torres")).toBeInTheDocument();
    expect(within(table).getByText("3001112233")).toBeInTheDocument();
    expect(
      within(table).queryByText("Beto Ramírez"),
    ).not.toBeInTheDocument();
    expect(
      within(table).queryByText("Diana Pardo"),
    ).not.toBeInTheDocument();

    const anaRow = within(table).getByRole("row", { name: /Ana Torres/ });

    expect(
      within(anaRow).getByRole("link", { name: "Ver ficha" }),
    ).toHaveAttribute("href", "/clientes/cus-ana");
  });

  it("amplía el rango al consultar los próximos 15 días", async () => {
    getAllMemberships.mockResolvedValue([
      membership("membership-ana", {
        customerId: "cus-ana",
        startDate: shift(-10),
        endDate: shift(6),
      }),
      membership("membership-beto", {
        customerId: "cus-beto",
        startDate: shift(-10),
        endDate: shift(11),
      }),
      membership("membership-long", {
        customerId: "cus-diana",
        startDate: shift(-10),
        endDate: shift(21),
      }),
    ]);

    const { user } = renderWithProviders(<ExpiringMembershipsPage />);

    const table = await screen.findByRole("table", {
      name: "Membresías activas que vencen en el rango seleccionado",
    });

    expect(
      within(table).queryByText("Beto Ramírez"),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: "15 días" }));
    await user.click(screen.getByRole("button", { name: "Consultar" }));

    await waitFor(() =>
      expect(within(table).getByText("Beto Ramírez")).toBeInTheDocument(),
    );
    expect(within(table).getByText("Ana Torres")).toBeInTheDocument();
    expect(
      within(table).queryByText("Diana Pardo"),
    ).not.toBeInTheDocument();
  });

  it("muestra el vacío cuando no hay vencimientos en el rango", async () => {
    getAllMemberships.mockResolvedValue([
      membership("membership-long", {
        customerId: "cus-diana",
        startDate: shift(-10),
        endDate: shift(40),
      }),
    ]);

    renderWithProviders(<ExpiringMembershipsPage />);

    expect(
      await screen.findByText("No hay membresías por vencer en este rango", {
        selector: "[data-slot='empty-title']",
      }),
    ).toBeInTheDocument();
  });
});
