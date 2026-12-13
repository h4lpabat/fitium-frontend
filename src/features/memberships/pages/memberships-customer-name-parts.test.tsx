import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Customer } from "@/features/customers/types/customer";
import { renderWithProviders } from "@/shared/test/render";

import { CurrentMembershipsPage } from "./current-memberships-page";
import { ExpiringMembershipsPage } from "./expiring-memberships-page";
import {
  buildTestMembership,
  FAKE_NOW,
  shiftBusinessDays,
  testCustomers,
  testPlans,
} from "./memberships-page-fixtures";

const { getAllMemberships, getCustomers, getMembershipPlans } = vi.hoisted(
  () => ({
    getAllMemberships: vi.fn(),
    getCustomers: vi.fn(),
    getMembershipPlans: vi.fn(),
  }),
);

vi.mock("@/features/memberships/api/membership.api", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("@/features/memberships/api/membership.api")
  >()),
  getAllMemberships,
}));

vi.mock("@/features/customers/api/customer.api", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("@/features/customers/api/customer.api")
  >()),
  getCustomers,
}));

vi.mock(
  "@/features/membership-plans/api/membership-plan.api",
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import("@/features/membership-plans/api/membership-plan.api")
    >()),
    getMembershipPlans,
  }),
);

const halfUppercaseCustomer: Customer = {
  id: "cus-juan",
  firstName: "Juan",
  lastName: "PÉREZ",
  email: null,
  phone: "3150001122",
  status: true,
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(FAKE_NOW);
  vi.clearAllMocks();
  getCustomers.mockResolvedValue([...testCustomers, halfUppercaseCustomer]);
  getMembershipPlans.mockResolvedValue(testPlans);
  getAllMemberships.mockResolvedValue([
    buildTestMembership("membership-juan", {
      customerId: "cus-juan",
      endDate: shiftBusinessDays(3),
    }),
  ]);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("Memberships - customer name parts", () => {
  it("formats each part of the customer name in the current memberships table", async () => {
    renderWithProviders(<CurrentMembershipsPage />);

    const table = await screen.findByRole("table", {
      name: "Membresías vigentes en la fecha consultada",
    });

    expect(within(table).getByText("Juan Pérez")).toBeInTheDocument();
    expect(within(table).queryByText("Juan PÉREZ")).not.toBeInTheDocument();
  });

  it("formats each part of the customer name in the expiring memberships table and its profile link", async () => {
    renderWithProviders(<ExpiringMembershipsPage />);

    const table = await screen.findByRole("table", {
      name: /Membresías activas que vencen/,
    });

    expect(within(table).getByText("Juan Pérez")).toBeInTheDocument();
    expect(
      within(table).getByRole("link", { name: "Ver ficha de Juan Pérez" }),
    ).toHaveAttribute("href", "/clientes/cus-juan");
  });
});
