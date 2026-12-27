import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/shared/test/render";

import { ExpiredMembershipsPage } from "./expired-memberships-page";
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

const TABLE_NAME = "Clientes con la membresía vencida en el rango seleccionado";

function expiredMemberships() {
  return [
    buildTestMembership("membership-ana", {
      customerId: "cus-ana",
      endDate: shiftBusinessDays(0),
      status: "EXPIRED",
    }),
    buildTestMembership("membership-beto", {
      customerId: "cus-beto",
      endDate: shiftBusinessDays(-19),
      status: "EXPIRED",
    }),
    // Renewed: not listed.
    buildTestMembership("membership-carol", {
      customerId: "cus-carol",
      endDate: shiftBusinessDays(-3),
      status: "EXPIRED",
    }),
    buildTestMembership("membership-carol-renewed", {
      customerId: "cus-carol",
      startDate: shiftBusinessDays(-1),
      endDate: shiftBusinessDays(29),
    }),
    // Expired 60 days ago: outside the default range.
    buildTestMembership("membership-diana", {
      customerId: "cus-diana",
      endDate: shiftBusinessDays(-59),
      status: "EXPIRED",
    }),
  ];
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(FAKE_NOW);
  vi.clearAllMocks();
  getAllMemberships.mockResolvedValue(expiredMemberships());
  getCustomers.mockResolvedValue(testCustomers);
  getMembershipPlans.mockResolvedValue(testPlans);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("ExpiredMembershipsPage", () => {
  it("lists who expired in the last 30 days, most recent first, without renewed customers", async () => {
    renderWithProviders(<ExpiredMembershipsPage />);

    const table = await screen.findByRole("table", { name: TABLE_NAME });
    const [, ...customerRows] = within(table).getAllByRole("row");

    expect(
      screen.getByRole("heading", { level: 1, name: "Membresías vencidas" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "30 días" })).toBeChecked();
    expect(customerRows).toHaveLength(2);
    expect(customerRows[0]).toHaveTextContent("Ana Torres");
    expect(customerRows[0]).toHaveTextContent("Hace 1 día");
    expect(customerRows[0]).toHaveTextContent("06 de diciembre de 2026");
    expect(customerRows[0]).toHaveTextContent("3001112233");
    expect(customerRows[1]).toHaveTextContent("Beto Ramírez");
    expect(customerRows[1]).toHaveTextContent("Hace 20 días");
    expect(
      within(customerRows[0]).getByRole("link", {
        name: "Ver ficha de Ana Torres",
      }),
    ).toHaveAttribute("href", "/clientes/cus-ana");
    expect(getAllMemberships).toHaveBeenCalledTimes(1);
    expect(getAllMemberships).toHaveBeenCalledWith({
      endDateFrom: shiftBusinessDays(-29),
    });
  });

  it("finds a customer by name without accents or by phone", async () => {
    const { user } = renderWithProviders(<ExpiredMembershipsPage />);
    const searchBox = await screen.findByRole("textbox", {
      name: "Buscar clientes con membresía vencida",
    });

    await user.type(searchBox, "ramirez");
    expect(screen.getByText("Beto Ramírez")).toBeInTheDocument();
    expect(screen.queryByText("Ana Torres")).not.toBeInTheDocument();

    await user.clear(searchBox);
    await user.type(searchBox, "300111");
    expect(screen.getByText("Ana Torres")).toBeInTheDocument();
    expect(screen.queryByText("Beto Ramírez")).not.toBeInTheDocument();
  });

  it("widens the range from an empty search", async () => {
    const { user } = renderWithProviders(<ExpiredMembershipsPage />);

    await user.type(
      await screen.findByRole("textbox", {
        name: "Buscar clientes con membresía vencida",
      }),
      "diana",
    );
    await user.click(
      screen.getByRole("button", { name: "Buscar en el último año" }),
    );

    expect(await screen.findByText("Diana Pardo")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "1 año" })).toBeChecked();
    expect(getAllMemberships).toHaveBeenLastCalledWith({
      endDateFrom: shiftBusinessDays(-364),
    });
  });

  it("reloads once with the chosen range when Consultar is pressed", async () => {
    const { user } = renderWithProviders(<ExpiredMembershipsPage />);
    await screen.findByText("Beto Ramírez");

    await user.click(screen.getByRole("radio", { name: "7 días" }));
    await user.click(screen.getByRole("button", { name: "Consultar" }));

    await waitFor(() =>
      expect(screen.queryByText("Beto Ramírez")).not.toBeInTheDocument(),
    );
    expect(screen.getByText("Ana Torres")).toBeInTheDocument();
    expect(getAllMemberships).toHaveBeenCalledTimes(2);

    await user.click(screen.getByRole("button", { name: "Consultar" }));
    await waitFor(() => expect(getAllMemberships).toHaveBeenCalledTimes(3));
  });

  it("names the applied range in the closed filters", async () => {
    const { user } = renderWithProviders(<ExpiredMembershipsPage />);
    await screen.findByText("Beto Ramírez");
    expect(screen.getByRole("button", { name: "Filtros" })).toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: "7 días" }));
    expect(screen.getByText("Últimos 30 días")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Consultar" }));
    expect(screen.getByText("Últimos 7 días")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Filtros (1 activo)" }),
    ).toBeInTheDocument();
  });

  it("shows who expired yesterday when the page was left open overnight", async () => {
    getAllMemberships.mockResolvedValue([
      buildTestMembership("membership-ana", {
        customerId: "cus-ana",
        endDate: shiftBusinessDays(1),
      }),
    ]);

    renderWithProviders(<ExpiredMembershipsPage />);
    await screen.findByText("No hay membresías vencidas en este rango", {
      selector: "[data-slot='empty-title']",
    });

    // 08:00 of December 8 in Bogota: the front desk comes back to the page.
    vi.setSystemTime(new Date("2026-12-08T13:00:00Z"));
    act(() => {
      fireEvent.focus(window);
    });

    expect(await screen.findByText("Ana Torres")).toBeInTheDocument();
    expect(screen.getByText("Hace 1 día")).toBeInTheDocument();
    expect(getAllMemberships).toHaveBeenLastCalledWith({
      endDateFrom: shiftBusinessDays(-28),
    });
  });

  it("keeps the widen button in place, disabled, while the longer range loads", async () => {
    getAllMemberships.mockResolvedValueOnce([]);
    const { user } = renderWithProviders(<ExpiredMembershipsPage />);
    const widenButton = await screen.findByRole("button", {
      name: "Buscar en el último año",
    });
    getAllMemberships.mockReturnValue(new Promise(() => {}));

    await user.click(widenButton);

    expect(
      screen.getByRole("button", { name: "Buscar en el último año" }),
    ).toBeDisabled();
    expect(
      screen.queryByRole("link", { name: "Ver membresías vigentes" }),
    ).not.toBeInTheDocument();
  });

  it("marks deactivated customers, who cannot buy a plan until reactivated", async () => {
    getCustomers.mockResolvedValue(
      testCustomers.map((customer) =>
        customer.id === "cus-ana" ? { ...customer, status: false } : customer,
      ),
    );

    renderWithProviders(<ExpiredMembershipsPage />);

    expect(
      await screen.findByRole("row", { name: /Ana Torres/ }),
    ).toHaveTextContent("Cliente inactivo");
    expect(screen.getByRole("row", { name: /Beto Ramírez/ })).not.toHaveTextContent(
      "Cliente inactivo",
    );
  });

  it("shows a skeleton while loading", async () => {
    getAllMemberships.mockReturnValue(new Promise(() => {}));

    renderWithProviders(<ExpiredMembershipsPage />);

    expect(
      await screen.findByRole("status", { name: "Cargando membresías" }),
    ).toHaveAttribute("aria-busy", "true");
  });

  it("shows the empty state", async () => {
    getAllMemberships.mockResolvedValue([]);

    renderWithProviders(<ExpiredMembershipsPage />);

    expect(
      await screen.findByText("No hay membresías vencidas en este rango", {
        selector: "[data-slot='empty-title']",
      }),
    ).toBeInTheDocument();
  });

  it("shows the error and recovers on retry", async () => {
    getAllMemberships
      .mockRejectedValueOnce(new Error("network down"))
      .mockResolvedValue(expiredMemberships());

    const { user } = renderWithProviders(<ExpiredMembershipsPage />);
    const alert = await screen.findByRole("alert");
    await user.click(within(alert).getByRole("button", { name: "Reintentar" }));

    expect(await screen.findByText("Ana Torres")).toBeInTheDocument();
  });
});
