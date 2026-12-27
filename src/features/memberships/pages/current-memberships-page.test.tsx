import { act, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/shared/test/render";

import type { Membership } from "../types/membership";
import { formatMembershipCalendarDay } from "../utils/membership";
import { CurrentMembershipsPage } from "./current-memberships-page";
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

type TestUser = ReturnType<typeof renderWithProviders>["user"];

/** December 1 of 2026 (a past day for `FAKE_NOW`), picked by its accessible name. */
async function pickFirstOfDecember(user: TestUser) {
  await user.click(
    screen.getByRole("button", { name: /^Fecha de consulta/ }),
  );
  await user.click(
    await screen.findByRole("button", {
      name: "martes, 1 de diciembre de 2026",
    }),
  );
}

async function pickPlan(user: TestUser, planName: string) {
  await user.click(
    screen.getByRole("combobox", { name: "Filtrar por plan" }),
  );
  await user.click(await screen.findByRole("option", { name: planName }));
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(FAKE_NOW);
  vi.clearAllMocks();
  getCustomers.mockResolvedValue(testCustomers);
  getMembershipPlans.mockResolvedValue(testPlans);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("CurrentMembershipsPage", () => {
  it("muestra las vigentes de hoy en Bogotá con cliente, plan, inicio y vence, y filtra por plan", async () => {
    getAllMemberships.mockResolvedValue([
      buildTestMembership("membership-ana", {
        customerId: "cus-ana",
        endDate: shiftBusinessDays(6),
      }),
      buildTestMembership("membership-beto", {
        customerId: "cus-beto",
        planId: "plan-anual",
        startDate: shiftBusinessDays(-20),
        endDate: shiftBusinessDays(40),
      }),
      // Last day with access is today in Bogota (already tomorrow in UTC).
      buildTestMembership("membership-carol", {
        customerId: "cus-carol",
        endDate: shiftBusinessDays(1),
      }),
      buildTestMembership("membership-future", {
        customerId: "cus-diana",
        startDate: shiftBusinessDays(1),
        endDate: shiftBusinessDays(30),
        isCurrent: false,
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
    expect(
      screen.getByRole("link", { name: "Ver membresías vencidas" }),
    ).toHaveAttribute("href", "/membresias/vencidas");

    const table = await screen.findByRole("table", {
      name: "Membresías vigentes en la fecha consultada",
    });

    expect(
      screen.getByText("Membresías activas al 07 de diciembre de 2026."),
    ).toBeInTheDocument();
    for (const header of ["Cliente", "Plan", "Inicio", "Vence"]) {
      expect(
        within(table).getByRole("columnheader", { name: header }),
      ).toBeInTheDocument();
    }
    expect(within(table).getByText("Ana Torres")).toBeInTheDocument();
    expect(within(table).getByText("Beto Ramírez")).toBeInTheDocument();
    expect(within(table).getByText("Carol Gómez")).toBeInTheDocument();
    expect(within(table).queryByText("Diana Pardo")).not.toBeInTheDocument();
    expect(
      within(table).getByText(
        formatMembershipCalendarDay(shiftBusinessDays(6), true) ?? "",
      ),
    ).toBeInTheDocument();

    // The server returns only the memberships covering the queried day.
    expect(getAllMemberships).toHaveBeenCalledTimes(1);
    expect(getAllMemberships).toHaveBeenCalledWith({ activeOn: "2026-12-07" });

    await user.click(
      screen.getByRole("combobox", { name: "Filtrar por plan" }),
    );
    await user.click(await screen.findByRole("option", { name: "Anual" }));
    await user.click(screen.getByRole("button", { name: "Consultar" }));

    await waitFor(() =>
      expect(within(table).queryByText("Ana Torres")).not.toBeInTheDocument(),
    );
    expect(within(table).getByText("Beto Ramírez")).toBeInTheDocument();
    // «Consultar» with the same server filter reloads it exactly once.
    expect(getAllMemberships).toHaveBeenCalledTimes(2);
  });

  it("counts and names only the filters already applied", async () => {
    getAllMemberships.mockResolvedValue([buildTestMembership("membership-ana")]);
    const { user } = renderWithProviders(<CurrentMembershipsPage />);
    await screen.findByText("Ana Torres");

    await pickPlan(user, "Anual");
    expect(screen.getByRole("button", { name: "Filtros" })).toBeInTheDocument();
    expect(screen.getByText("07 dic 2026", { selector: "p" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Consultar" }));
    expect(
      screen.getByRole("button", { name: "Filtros (1 activo)" }),
    ).toBeInTheDocument();
    expect(screen.getByText("07 dic 2026 · Anual")).toBeInTheDocument();
  });

  it("does not count a filter just because midnight passed", async () => {
    getAllMemberships.mockResolvedValue([buildTestMembership("membership-ana")]);
    const { user } = renderWithProviders(<CurrentMembershipsPage />);
    await screen.findByText("Ana Torres");

    vi.setSystemTime(new Date("2026-12-08T05:30:00Z"));
    await pickPlan(user, "Anual");

    expect(screen.getByRole("button", { name: "Filtros" })).toBeInTheDocument();
  });

  it("moves the default date to the new Bogota day when Consultar is pressed after midnight", async () => {
    getAllMemberships.mockResolvedValue([buildTestMembership("membership-ana")]);

    const { user } = renderWithProviders(<CurrentMembershipsPage />);

    expect(
      await screen.findByText("Membresías activas al 07 de diciembre de 2026."),
    ).toBeInTheDocument();

    // 00:30 of December 8 in Bogota.
    vi.setSystemTime(new Date("2026-12-08T05:30:00Z"));
    await user.click(screen.getByRole("button", { name: "Consultar" }));

    expect(
      await screen.findByText("Membresías activas al 08 de diciembre de 2026."),
    ).toBeInTheDocument();
    expect(getAllMemberships).toHaveBeenLastCalledWith({
      activeOn: "2026-12-08",
    });
  });

  it("while a past date loads, keeps the previous date's rows and never shows a false empty state", async () => {
    let resolveHistory: (memberships: Membership[]) => void = () => {};
    const history = new Promise<Membership[]>((resolve) => {
      resolveHistory = resolve;
    });
    getAllMemberships.mockImplementation(
      (filters: { activeOn?: string }) =>
        filters.activeOn === "2026-12-07"
          ? Promise.resolve([
              buildTestMembership("membership-ana", {
                startDate: shiftBusinessDays(-3),
              }),
            ])
          : history,
    );

    const { user } = renderWithProviders(<CurrentMembershipsPage />);

    expect(await screen.findByText("Ana Torres")).toBeInTheDocument();

    await pickFirstOfDecember(user);
    await user.click(screen.getByRole("button", { name: "Consultar" }));

    await waitFor(() =>
      expect(getAllMemberships).toHaveBeenLastCalledWith({
        activeOn: "2026-12-01",
      }),
    );
    // A new day changes the query key: exactly one request, no extra refetch.
    expect(getAllMemberships).toHaveBeenCalledTimes(2);
    expect(
      screen.queryByText("No hay membresías vigentes en esa fecha", {
        selector: "[data-slot='empty-title']",
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText("Membresías activas al 07 de diciembre de 2026."),
    ).toBeInTheDocument();
    expect(screen.getByText("Ana Torres")).toBeInTheDocument();

    await act(async () => {
      resolveHistory([
        buildTestMembership("membership-carol", {
          customerId: "cus-carol",
          startDate: shiftBusinessDays(-20),
          endDate: shiftBusinessDays(-2),
          status: "EXPIRED",
          isCurrent: false,
        }),
      ]);
    });

    expect(
      await screen.findByText("Membresías activas al 01 de diciembre de 2026."),
    ).toBeInTheDocument();
    expect(screen.getByText("Carol Gómez")).toBeInTheDocument();
    expect(screen.queryByText("Ana Torres")).not.toBeInTheDocument();
  });

  it("while another day loads, the empty-state way out matches the plan on screen", async () => {
    let resolveFirstOfDecember: (memberships: Membership[]) => void = () => {};
    getAllMemberships.mockImplementation((filters: { activeOn?: string }) =>
      filters.activeOn === "2026-12-07"
        ? Promise.resolve([])
        : new Promise<Membership[]>((resolve) => {
            resolveFirstOfDecember = resolve;
          }),
    );

    const { user } = renderWithProviders(<CurrentMembershipsPage />);

    expect(
      await screen.findByRole("link", { name: "Registrar una venta" }),
    ).toBeInTheDocument();

    await pickPlan(user, "Anual");
    await pickFirstOfDecember(user);
    await user.click(screen.getByRole("button", { name: "Consultar" }));

    await waitFor(() =>
      expect(getAllMemberships).toHaveBeenLastCalledWith({
        activeOn: "2026-12-01",
      }),
    );
    // Still today's rows, fetched for every plan: dropping the plan filter
    // would not help, so the action stays "Registrar una venta".
    expect(
      screen.getByRole("link", { name: "Registrar una venta" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Ver todos los planes" }),
    ).not.toBeInTheDocument();

    await act(async () => {
      resolveFirstOfDecember([]);
    });

    expect(
      await screen.findByRole("button", { name: "Ver todos los planes" }),
    ).toBeInTheDocument();
  });

  it("while another day loads, keeps the table page of the rows on screen", async () => {
    const todaysMemberships = Array.from({ length: 11 }, (_unused, index) =>
      buildTestMembership(`membership-${index}`),
    );
    getAllMemberships.mockImplementation((filters: { activeOn?: string }) =>
      filters.activeOn === "2026-12-07"
        ? Promise.resolve(todaysMemberships)
        : new Promise<Membership[]>(() => {}),
    );

    const { user } = renderWithProviders(<CurrentMembershipsPage />);

    await user.click(
      await screen.findByRole("button", { name: "Ir a la página 2" }),
    );
    expect(
      screen.getByRole("button", { name: "Ir a la página 2" }),
    ).toHaveAttribute("aria-current", "page");

    await pickFirstOfDecember(user);
    await user.click(screen.getByRole("button", { name: "Consultar" }));

    await waitFor(() =>
      expect(getAllMemberships).toHaveBeenLastCalledWith({
        activeOn: "2026-12-01",
      }),
    );
    expect(
      screen.getByRole("button", { name: "Ir a la página 2" }),
    ).toHaveAttribute("aria-current", "page");
  });

  it("keeps the selected plan visible in the filters after a query fails", async () => {
    getAllMemberships.mockImplementation((filters: { activeOn?: string }) =>
      filters.activeOn === "2026-12-07"
        ? Promise.resolve([buildTestMembership("membership-ana")])
        : Promise.reject(new Error("network down")),
    );

    const { user } = renderWithProviders(<CurrentMembershipsPage />);

    expect(await screen.findByText("Ana Torres")).toBeInTheDocument();

    await pickPlan(user, "Anual");
    await pickFirstOfDecember(user);
    await user.click(screen.getByRole("button", { name: "Consultar" }));

    await screen.findByRole("alert");
    expect(
      screen.getByRole("combobox", { name: "Filtrar por plan" }),
    ).toHaveTextContent("Anual");
  });

  it("muestra un esqueleto mientras carga", async () => {
    getAllMemberships.mockReturnValue(new Promise(() => {}));

    renderWithProviders(<CurrentMembershipsPage />);

    expect(
      await screen.findByRole("status", { name: "Cargando membresías" }),
    ).toHaveAttribute("aria-busy", "true");
  });

  it("muestra el vacío con un acceso para registrar una venta", async () => {
    getAllMemberships.mockResolvedValue([]);

    renderWithProviders(<CurrentMembershipsPage />);

    expect(
      await screen.findByText("No hay membresías vigentes en esa fecha", {
        selector: "[data-slot='empty-title']",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Registrar una venta" }),
    ).toHaveAttribute("href", "/ventas/nueva");
  });

  it("en el vacío con un plan filtrado permite volver a todos los planes", async () => {
    getAllMemberships.mockResolvedValue([
      buildTestMembership("membership-ana", { planId: "plan-mensual" }),
    ]);

    const { user } = renderWithProviders(<CurrentMembershipsPage />);

    await user.click(
      await screen.findByRole("combobox", { name: "Filtrar por plan" }),
    );
    await user.click(await screen.findByRole("option", { name: "Anual" }));
    await user.click(screen.getByRole("button", { name: "Consultar" }));

    await user.click(
      await screen.findByRole("button", { name: "Ver todos los planes" }),
    );

    expect(await screen.findByText("Ana Torres")).toBeInTheDocument();
  });

  it("keeps the filters usable after an error so another query can be made", async () => {
    getAllMemberships
      .mockRejectedValueOnce(new Error("network down"))
      .mockResolvedValue([buildTestMembership("membership-ana")]);

    const { user } = renderWithProviders(<CurrentMembershipsPage />);

    await screen.findByRole("alert");

    expect(
      screen.getByRole("combobox", { name: "Filtrar por plan" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Consultar" }));

    expect(await screen.findByText("Ana Torres")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("muestra el error con «Reintentar» y se recupera al reintentar", async () => {
    getAllMemberships
      .mockRejectedValueOnce(new Error("network down"))
      .mockResolvedValue([buildTestMembership("membership-ana")]);

    const { user } = renderWithProviders(<CurrentMembershipsPage />);

    const alert = await screen.findByRole("alert");

    expect(
      within(alert).getByRole("heading", {
        name: "No pudimos cargar las membresías",
      }),
    ).toBeInTheDocument();

    await user.click(within(alert).getByRole("button", { name: "Reintentar" }));

    expect(await screen.findByText("Ana Torres")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
