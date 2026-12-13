import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { CustomerMembership } from "@/features/customers/types/customer-history";

import { CustomerMembershipSection } from "./customer-membership-section";

function buildMembership(planName: string): CustomerMembership {
  return {
    id: "membership-1",
    planName,
    startDate: "2026-11-01T12:00:00.000Z",
    endDate: "2026-12-01T12:00:00.000Z",
    status: "ACTIVE",
  };
}

describe("CustomerMembershipSection - plan name display", () => {
  it("shows a single-case plan name in sentence case", () => {
    render(<CustomerMembershipSection membership={buildMembership("PLAN MENSUAL")} />);

    const table = screen.getByRole("table", { name: "Membresía vigente del cliente" });
    expect(within(table).getByRole("cell", { name: "Plan mensual" })).toBeInTheDocument();
    expect(within(table).queryByText("PLAN MENSUAL")).not.toBeInTheDocument();
  });

  it("keeps a mixed-case plan name such as «Plan VIP» unchanged", () => {
    render(<CustomerMembershipSection membership={buildMembership("Plan VIP")} />);

    expect(screen.getByRole("cell", { name: "Plan VIP" })).toBeInTheDocument();
  });
});
