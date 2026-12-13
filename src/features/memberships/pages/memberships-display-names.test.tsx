import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Customer } from "@/features/customers/types/customer";
import type { MembershipPlan } from "@/features/membership-plans/types/membership-plan";
import { renderWithProviders } from "@/shared/test/render";

import { CurrentMembershipsPage } from "./current-memberships-page";
import { ExpiringMembershipsPage } from "./expiring-memberships-page";
import {
  buildTestMembership,
  FAKE_NOW,
  shiftBusinessDays,
  testCustomers,
} from "./memberships-page-fixtures";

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

const shoutedCustomer: Customer = {
  id: "cus-maria",
  firstName: "MARÍA",
  lastName: "DE LA CRUZ",
  email: null,
  phone: "3150001122",
  status: true,
};

const displayPlans: MembershipPlan[] = [
  {
    id: "plan-trimestral",
    name: "PLAN TRIMESTRAL",
    price: 250_000,
    status: true,
    durationDays: 90,
    durationMonths: 3,
  },
  {
    id: "plan-vip",
    name: "Plan VIP",
    price: 300_000,
    status: true,
    durationDays: 30,
    durationMonths: 1,
  },
  {
    id: "plan-crossfit",
    name: "CrossFit",
    price: 150_000,
    status: true,
    durationDays: 30,
    durationMonths: 1,
  },
];

function displayMemberships() {
  return [
    buildTestMembership("membership-maria", {
      customerId: "cus-maria",
      planId: "plan-trimestral",
      endDate: shiftBusinessDays(3),
    }),
    buildTestMembership("membership-ana", {
      customerId: "cus-ana",
      planId: "plan-vip",
      endDate: shiftBusinessDays(4),
    }),
    buildTestMembership("membership-beto", {
      customerId: "cus-beto",
      planId: "plan-crossfit",
      endDate: shiftBusinessDays(5),
    }),
  ];
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(FAKE_NOW);
  vi.clearAllMocks();
  getCustomers.mockResolvedValue([...testCustomers, shoutedCustomer]);
  getMembershipPlans.mockResolvedValue(displayPlans);
  getAllMemberships.mockResolvedValue(displayMemberships());
});

afterEach(() => {
  vi.useRealTimers();
});

describe("Memberships display names", () => {
  it("shows single-case customer and plan names in readable case in the current memberships table", async () => {
    renderWithProviders(<CurrentMembershipsPage />);

    const table = await screen.findByRole("table", {
      name: "Membresías vigentes en la fecha consultada",
    });

    expect(within(table).getByText("María de la Cruz")).toBeInTheDocument();
    expect(within(table).getByText("Plan trimestral")).toBeInTheDocument();
    expect(within(table).queryByText("MARÍA DE LA CRUZ")).not.toBeInTheDocument();
    expect(within(table).queryByText("PLAN TRIMESTRAL")).not.toBeInTheDocument();
    expect(within(table).getByText("Plan VIP")).toBeInTheDocument();
    expect(within(table).getByText("CrossFit")).toBeInTheDocument();
  });

  it("keeps the customer sort order of the current memberships table", async () => {
    renderWithProviders(<CurrentMembershipsPage />);

    const table = await screen.findByRole("table", {
      name: "Membresías vigentes en la fecha consultada",
    });
    const customerCells = within(table)
      .getAllByRole("row")
      .slice(1)
      .map((row) => within(row).getAllByRole("cell")[0]?.textContent);

    expect(customerCells).toEqual([
      "Ana Torres",
      "Beto Ramírez",
      "María de la Cruz",
    ]);
  });

  it("labels plan filter options in readable case and still filters by the same plan id", async () => {
    const { user } = renderWithProviders(<CurrentMembershipsPage />);

    const table = await screen.findByRole("table", {
      name: "Membresías vigentes en la fecha consultada",
    });

    await user.click(
      screen.getByRole("combobox", { name: "Filtrar por plan" }),
    );
    expect(
      await screen.findByRole("option", { name: "Plan trimestral" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("option", { name: "PLAN TRIMESTRAL" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Plan VIP" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "CrossFit" })).toBeInTheDocument();

    await user.click(screen.getByRole("option", { name: "Plan trimestral" }));
    expect(
      screen.getByRole("combobox", { name: "Filtrar por plan" }),
    ).toHaveTextContent("Plan trimestral");
    await user.click(screen.getByRole("button", { name: "Consultar" }));

    await waitFor(() =>
      expect(within(table).queryByText("Ana Torres")).not.toBeInTheDocument(),
    );
    expect(within(table).getByText("María de la Cruz")).toBeInTheDocument();
    // The server request is unchanged: the plan filter stays client-side.
    expect(getAllMemberships).toHaveBeenLastCalledWith({
      activeOn: "2026-12-07",
    });
  });

  it("shows readable customer and plan names in the expiring memberships table", async () => {
    renderWithProviders(<ExpiringMembershipsPage />);

    const table = await screen.findByRole("table", {
      name: /Membresías activas que vencen/,
    });

    expect(within(table).getByText("María de la Cruz")).toBeInTheDocument();
    expect(within(table).getByText("Plan trimestral")).toBeInTheDocument();
    expect(within(table).queryByText("MARÍA DE LA CRUZ")).not.toBeInTheDocument();
    expect(within(table).getByText("Plan VIP")).toBeInTheDocument();
    expect(within(table).getByText("CrossFit")).toBeInTheDocument();

    const mariaRow = within(table).getByRole("row", {
      name: /María de la Cruz/,
    });

    expect(
      within(mariaRow).getByRole("link", {
        name: "Ver ficha de María de la Cruz",
      }),
    ).toHaveAttribute("href", "/clientes/cus-maria");
    expect(getAllMemberships).toHaveBeenCalledWith({ status: "ACTIVE" });
  });

  it("falls back to a generic profile link name when the customer name is missing", async () => {
    getCustomers.mockResolvedValue([
      { ...shoutedCustomer, id: "cus-blank", firstName: "", lastName: " " },
    ]);
    getAllMemberships.mockResolvedValue([
      buildTestMembership("membership-blank", {
        customerId: "cus-blank",
        endDate: shiftBusinessDays(3),
      }),
      buildTestMembership("membership-unknown", {
        customerId: "cus-unknown",
        endDate: shiftBusinessDays(4),
      }),
    ]);

    renderWithProviders(<ExpiringMembershipsPage />);

    const table = await screen.findByRole("table", {
      name: /Membresías activas que vencen/,
    });
    const profileLinks = within(table).getAllByRole("link", {
      name: "Ver ficha del cliente",
    });

    expect(profileLinks.map((link) => link.getAttribute("href"))).toEqual(
      expect.arrayContaining(["/clientes/cus-blank", "/clientes/cus-unknown"]),
    );
    expect(profileLinks).toHaveLength(2);
  });

  it("names the profile link of a real customer even when the name equals the missing-customer text", async () => {
    getCustomers.mockResolvedValue([
      {
        ...shoutedCustomer,
        id: "cus-literal",
        firstName: "Cliente",
        lastName: "no disponible",
      },
    ]);
    getAllMemberships.mockResolvedValue([
      buildTestMembership("membership-literal", {
        customerId: "cus-literal",
        endDate: shiftBusinessDays(3),
      }),
    ]);

    renderWithProviders(<ExpiringMembershipsPage />);

    const table = await screen.findByRole("table", {
      name: /Membresías activas que vencen/,
    });

    expect(
      within(table).getByRole("link", {
        // Each name part is formatted on its own: lowercase "no disponible" reads "No Disponible".
        name: "Ver ficha de Cliente No Disponible",
      }),
    ).toHaveAttribute("href", "/clientes/cus-literal");
  });
});
