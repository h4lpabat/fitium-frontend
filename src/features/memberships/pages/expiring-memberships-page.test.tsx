import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/shared/test/render";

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

const TABLE_NAME = "Membresías activas que vencen en el rango seleccionado";

function rangeMemberships() {
  return [
    // Last day with access is today in Bogota (already tomorrow in UTC).
    buildTestMembership("membership-carol", {
      customerId: "cus-carol",
      endDate: shiftBusinessDays(1),
    }),
    buildTestMembership("membership-ana", {
      customerId: "cus-ana",
      endDate: shiftBusinessDays(6),
    }),
    buildTestMembership("membership-beto", {
      customerId: "cus-beto",
      endDate: shiftBusinessDays(11),
    }),
    buildTestMembership("membership-long", {
      customerId: "cus-diana",
      endDate: shiftBusinessDays(21),
    }),
  ];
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

describe("ExpiringMembershipsPage", () => {
  it("usa hoy en Bogotá, el rango de 7 días por defecto, el teléfono y el enlace a la ficha", async () => {
    getAllMemberships.mockResolvedValue(rangeMemberships());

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

    const table = await screen.findByRole("table", { name: TABLE_NAME });

    expect(screen.getByRole("radio", { name: "7 días" })).toBeChecked();
    expect(
      screen.getByText(
        "Vencen entre el 07 de diciembre de 2026 y el 14 de diciembre de 2026, ambos incluidos.",
      ),
    ).toBeInTheDocument();
    expect(
      within(table).getByRole("columnheader", { name: "Teléfono" }),
    ).toBeInTheDocument();
    expect(
      within(table).getByRole("columnheader", { name: "Acciones" }),
    ).toBeInTheDocument();
    expect(within(table).getByText("Carol Gómez")).toBeInTheDocument();
    expect(within(table).getByText("Ana Torres")).toBeInTheDocument();
    expect(within(table).getByText("3001112233")).toBeInTheDocument();
    expect(within(table).queryByText("Beto Ramírez")).not.toBeInTheDocument();
    expect(within(table).queryByText("Diana Pardo")).not.toBeInTheDocument();

    const anaRow = within(table).getByRole("row", { name: /Ana Torres/ });

    expect(
      within(anaRow).getByRole("link", { name: "Ver ficha de Ana Torres" }),
    ).toHaveAttribute("href", "/clientes/cus-ana");

    // Only memberships that are effectively ACTIVE today can expire.
    expect(getAllMemberships).toHaveBeenCalledTimes(1);
    expect(getAllMemberships).toHaveBeenCalledWith({ status: "ACTIVE" });
  });

  it("names the applied range in the closed filters", async () => {
    getAllMemberships.mockResolvedValue(rangeMemberships());
    const { user } = renderWithProviders(<ExpiringMembershipsPage />);
    await screen.findByRole("table", { name: TABLE_NAME });

    await user.click(screen.getByRole("radio", { name: "15 días" }));
    expect(screen.getByText("Próximos 7 días")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Consultar" }));
    expect(screen.getByText("Próximos 15 días")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Filtros (1 activo)" }),
    ).toBeInTheDocument();
  });

  it("amplía el rango a 15 días al consultar, con una sola recarga", async () => {
    getAllMemberships.mockResolvedValue(rangeMemberships());

    const { user } = renderWithProviders(<ExpiringMembershipsPage />);

    const table = await screen.findByRole("table", { name: TABLE_NAME });

    expect(within(table).queryByText("Beto Ramírez")).not.toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: "15 días" }));
    await user.click(screen.getByRole("button", { name: "Consultar" }));

    await waitFor(() =>
      expect(within(table).getByText("Beto Ramírez")).toBeInTheDocument(),
    );
    expect(within(table).getByText("Ana Torres")).toBeInTheDocument();
    expect(within(table).queryByText("Diana Pardo")).not.toBeInTheDocument();
    expect(getAllMemberships).toHaveBeenCalledTimes(2);
  });

  it("moves the range to the new Bogota day when Consultar is pressed after midnight", async () => {
    getAllMemberships.mockResolvedValue(rangeMemberships());

    const { user } = renderWithProviders(<ExpiringMembershipsPage />);

    expect(
      await screen.findByText(
        "Vencen entre el 07 de diciembre de 2026 y el 14 de diciembre de 2026, ambos incluidos.",
      ),
    ).toBeInTheDocument();

    // 00:30 of December 8 in Bogota.
    vi.setSystemTime(new Date("2026-12-08T05:30:00Z"));
    await user.click(screen.getByRole("button", { name: "Consultar" }));

    expect(
      await screen.findByText(
        "Vencen entre el 08 de diciembre de 2026 y el 15 de diciembre de 2026, ambos incluidos.",
      ),
    ).toBeInTheDocument();
  });

  it("muestra un esqueleto mientras carga", async () => {
    getAllMemberships.mockReturnValue(new Promise(() => {}));

    renderWithProviders(<ExpiringMembershipsPage />);

    expect(
      await screen.findByRole("status", { name: "Cargando membresías" }),
    ).toHaveAttribute("aria-busy", "true");
  });

  it("muestra el vacío y permite ampliar el rango a 30 días", async () => {
    getAllMemberships.mockResolvedValue([
      buildTestMembership("membership-long", {
        customerId: "cus-diana",
        endDate: shiftBusinessDays(21),
      }),
    ]);

    const { user } = renderWithProviders(<ExpiringMembershipsPage />);

    expect(
      await screen.findByText("No hay membresías por vencer en este rango", {
        selector: "[data-slot='empty-title']",
      }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Ver los próximos 30 días" }),
    );

    expect(await screen.findByText("Diana Pardo")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "30 días" })).toBeChecked();
  });

  it("keeps the range filter usable after an error so another query can be made", async () => {
    getAllMemberships
      .mockRejectedValueOnce(new Error("network down"))
      .mockResolvedValue(rangeMemberships());

    const { user } = renderWithProviders(<ExpiringMembershipsPage />);

    await screen.findByRole("alert");

    await user.click(screen.getByRole("radio", { name: "15 días" }));
    await user.click(screen.getByRole("button", { name: "Consultar" }));

    expect(await screen.findByText("Beto Ramírez")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("muestra el error con «Reintentar» y se recupera al reintentar", async () => {
    getAllMemberships
      .mockRejectedValueOnce(new Error("network down"))
      .mockResolvedValue(rangeMemberships());

    const { user } = renderWithProviders(<ExpiringMembershipsPage />);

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
