import { createRef } from "react";
import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Customer } from "@/features/customers";
import { renderWithProviders } from "@/shared/test/render";

import type { ChargeSaleFormController } from "../hooks/use-charge-sale-form";
import type { SaleAttemptState } from "../hooks/use-sale-attempt";
import { buildCartLine, buildPlanEntry, buildProductEntry } from "../test/sale-cart-fixtures";
import { ChargeSaleSummary } from "./charge-sale-summary";
import { SaleCustomerPicker } from "./sale-customer-picker";
import { SaleCustomerSearch } from "./sale-customer-search";
import { SaleMembershipSummary } from "./sale-membership-summary";

const { getCustomers } = vi.hoisted(() => ({ getCustomers: vi.fn() }));

vi.mock("@/features/customers/api/customer.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/customers/api/customer.api")>()),
  getCustomers,
}));

const shoutedCustomer: Customer = {
  id: "customer-1",
  firstName: "JUAN",
  lastName: "PÉREZ",
  email: null,
  phone: "3001234567",
  status: true,
};
const shoutedPlanLine = buildCartLine(buildPlanEntry({ name: "PLAN MENSUAL" }));

beforeEach(() => {
  vi.clearAllMocks();
  getCustomers.mockResolvedValue([shoutedCustomer]);
});

describe("ChargeSaleSummary - display names", () => {
  it("lists the lines to charge in sentence case", () => {
    const chargeForm = {
      isSubmitting: false,
      isInstallments: false,
      canSubmit: true,
      total: 105_000,
      pendingBalance: 0,
      serverErrorMessage: null,
      isNotRegisteredNoticeHidden: false,
    } as unknown as ChargeSaleFormController;
    const saleAttempt = { status: "idle", isSubmitLocked: false } as unknown as SaleAttemptState;

    renderWithProviders(
      <ChargeSaleSummary
        review={{
          currentLines: [buildCartLine(buildProductEntry({ name: "PROTEÍNA WHEY", price: 25_000 })), shoutedPlanLine],
          currentTotal: 105_000,
          changes: [],
        }}
        chargeForm={chargeForm}
        refreshFailure={null}
        saleAttempt={saleAttempt}
        onUpdateCart={vi.fn()}
      />,
    );

    const lines = screen.getByRole("list", { name: "Productos por cobrar" });
    expect(lines).toHaveTextContent("Proteína whey");
    expect(lines).toHaveTextContent("Plan mensual");
  });
});

describe("SaleMembershipSummary - display names", () => {
  it("shows the plan and the customer in sentence case", () => {
    renderWithProviders(<SaleMembershipSummary planLine={shoutedPlanLine} customer={shoutedCustomer} />);

    expect(screen.getByText("Plan mensual")).toBeInTheDocument();
    expect(screen.getByText("Juan Pérez")).toBeInTheDocument();
  });
});

describe("SaleCustomerSearch - display names", () => {
  it("shows each result name formatted and still finds it whatever the case typed", async () => {
    const { user } = renderWithProviders(
      <SaleCustomerSearch onSelectCustomer={vi.fn()} isReadOnly={false} searchInputRef={createRef()} />,
    );

    expect(await screen.findByRole("button", { name: "Seleccionar a Juan Pérez" })).toHaveTextContent("Juan Pérez");

    await user.type(screen.getByLabelText("Buscar cliente"), "juan pérez");

    expect(screen.getByRole("button", { name: "Seleccionar a Juan Pérez" })).toBeInTheDocument();
  });
});

describe("SaleCustomerPicker - display names", () => {
  it("shows the selected customer formatted", () => {
    renderWithProviders(
      <SaleCustomerPicker
        selectedCustomer={shoutedCustomer}
        onSelectCustomer={vi.fn()}
        isRequired={false}
        isReadOnly={false}
        searchInputRef={createRef()}
      />,
    );

    expect(screen.getByText("Juan Pérez")).toBeInTheDocument();
  });
});
