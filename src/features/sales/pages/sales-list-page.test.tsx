import { screen, waitFor, within } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useAuthStore } from "@/features/auth";
import { queryKeys } from "@/shared/api/query-keys";
import { renderWithProviders } from "@/shared/test/render";
import { formatCurrency, formatDateTime } from "@/shared/utils/format";

import type { SaleSummaryOutput } from "../api/sale-response";
import { SalesListPage } from "./sales-list-page";

const {
  findSaleByNumber,
  getAllSales,
  getCustomers,
  getCashRegisters,
} = vi.hoisted(() => ({
  findSaleByNumber: vi.fn(),
  getAllSales: vi.fn(),
  getCustomers: vi.fn(),
  getCashRegisters: vi.fn(),
}));

vi.mock("@/features/sales/api/sale.api", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("@/features/sales/api/sale.api")>();

  return { ...original, findSaleByNumber, getAllSales };
});

vi.mock("@/features/customers/api/customer.api", async (importOriginal) => {
  const original =
    await importOriginal<
      typeof import("@/features/customers/api/customer.api")
    >();

  return { ...original, getCustomers };
});

vi.mock(
  "@/features/cash-register/api/cash-register.api",
  async (importOriginal) => {
    const original =
      await importOriginal<
        typeof import("@/features/cash-register/api/cash-register.api")
      >();

    return { ...original, getCashRegisters };
  },
);

// 22:00 of December 7 in Bogota (already December 8 in UTC).
const FAKE_NOW = new Date("2026-12-08T03:00:00Z");
const BOGOTA_TODAY = "2026-12-07";

const testCustomers = [
  {
    id: "customer-1",
    firstName: "María",
    lastName: "López",
    email: null,
    phone: null,
    status: true,
  },
  {
    id: "customer-2",
    firstName: "Carlos",
    lastName: "Ruiz",
    email: null,
    phone: null,
    status: true,
  },
];

const testCashRegister = {
  id: "cash-1",
  registerNumber: 12,
  initialAmount: 0,
  openedAt: "2026-12-07T12:00:00.000Z",
  status: "OPEN" as const,
};

function buildSale(
  overrides: Partial<SaleSummaryOutput> = {},
): SaleSummaryOutput {
  return {
    id: "sale-1",
    cashRegisterId: "cash-1",
    userId: "user-1",
    customerId: "customer-1",
    paymentType: "CASH",
    status: "PAID",
    total: 100_000,
    pendingBalance: 0,
    createdAt: "2026-12-07T15:00:00.000Z",
    cancelledAt: null,
    cancelledById: null,
    cancellationReason: null,
    saleNumber: 45,
    ...overrides,
  };
}

const testSales = [
  buildSale(),
  buildSale({
    id: "sale-2",
    saleNumber: 46,
    userId: "user-2",
    customerId: "customer-2",
    paymentType: "INSTALLMENTS",
    status: "PENDING",
    total: 50_000,
    pendingBalance: 30_000,
    createdAt: "2026-12-07T16:00:00.000Z",
  }),
  buildSale({
    id: "sale-3",
    saleNumber: 47,
    customerId: null,
    status: "CANCELLED",
    total: 30_000,
    createdAt: "2026-12-07T17:00:00.000Z",
  }),
];

function money(amount: number) {
  return formatCurrency(amount).replace(/\s/g, " ");
}

function renderPage() {
  return renderWithProviders(<SalesListPage />, {
    route: "/ventas",
    path: "/ventas",
  });
}

function getTotalsRegion() {
  return screen.getByRole("region", { name: "Totales del filtro" });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(FAKE_NOW);
  vi.clearAllMocks();
  useAuthStore.setState({
    accessToken: "access",
    refreshToken: "refresh",
    user: { id: "user-1", name: "Ana Pérez" },
  });
  getCustomers.mockResolvedValue(testCustomers);
  getCashRegisters.mockResolvedValue([testCashRegister]);
  getAllSales.mockImplementation((filters: { status?: string }) =>
    Promise.resolve(
      filters.status === "PENDING"
        ? testSales.filter((sale) => sale.status === "PENDING")
        : testSales,
    ),
  );
});

afterEach(() => {
  vi.useRealTimers();
});

describe("SalesListPage", () => {
  it("lists today's Bogota sales with filters, columns and clearly labelled totals", async () => {
    renderPage();

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Lista de ventas del día",
      }),
    ).toBeInTheDocument();
    const table = await screen.findByRole("table", {
      name: "Lista de ventas del día",
    });

    expect(getAllSales.mock.calls[0][0]).toEqual({
      startDate: BOGOTA_TODAY,
      endDate: BOGOTA_TODAY,
    });
    expect(
      screen.getByRole("button", { name: "Pendiente de cobrar" }),
    ).toHaveAttribute("aria-pressed", "false");
    // The primary action of the list opens the new-sale screen.
    expect(screen.getByRole("link", { name: "Nueva venta" })).toHaveAttribute(
      "href",
      "/ventas/nueva",
    );
    expect(
      screen
        .getAllByRole("link")
        .map((saleLink) => saleLink.getAttribute("href"))
        .sort(),
    ).toEqual(["/ventas/nueva", "/ventas/sale-1", "/ventas/sale-2", "/ventas/sale-3"]);

    expect(
      screen.getByRole("button", { name: /^Fecha 07 de diciembre de 2026/ }),
    ).toBeInTheDocument();
    for (const filterName of [
      "Filtrar por caja",
      "Filtrar por usuario",
      "Filtrar por estado",
    ]) {
      expect(
        screen.getByRole("combobox", { name: filterName }),
      ).toBeInTheDocument();
    }
    expect(screen.getByRole("button", { name: "Filtrar" })).toBeInTheDocument();

    for (const columnName of ["#", "Hora", "Cliente", "Tipo", "Total", "Estado"]) {
      expect(
        within(table).getByRole("columnheader", { name: columnName }),
      ).toBeInTheDocument();
    }
    expect(within(table).getAllByText("V-000045").length).toBeGreaterThan(0);
    expect(within(table).getByText("María López")).toBeInTheDocument();
    expect(within(table).getByText("Carlos Ruiz")).toBeInTheDocument();
    expect(within(table).getByText("Sin cliente")).toBeInTheDocument();
    expect(within(table).getAllByText("Contado")).toHaveLength(2);
    expect(within(table).getByText("Abonos")).toBeInTheDocument();
    expect(within(table).getByText("Pagada")).toBeInTheDocument();
    expect(within(table).getByText("Pendiente")).toBeInTheDocument();
    expect(within(table).getByText("Cancelada")).toBeInTheDocument();

    const totals = getTotalsRegion();
    expect(within(totals).getByText("Ventas válidas")).toBeInTheDocument();
    expect(within(totals).getByText("2")).toBeInTheDocument();
    expect(within(totals).getByText("1 cancelada no se cuenta")).toBeInTheDocument();
    expect(
      within(totals).getByText("Pagado de estas ventas"),
    ).toBeInTheDocument();
    expect(within(totals).getByText(money(120_000))).toBeInTheDocument();
    expect(
      within(totals).getByText(
        "Incluye abonos hechos después y pagos con tarjeta o transferencia. No es el cuadre de caja.",
      ),
    ).toBeInTheDocument();
    expect(within(totals).getByText("Saldo por cobrar")).toBeInTheDocument();
    expect(within(totals).getByText(money(30_000))).toBeInTheDocument();
  });

  it("«Pendiente de cobrar» filters by status on the server and can be turned off", async () => {
    const { user } = renderPage();

    const table = await screen.findByRole("table", {
      name: "Lista de ventas del día",
    });
    const pendingButton = screen.getByRole("button", {
      name: "Pendiente de cobrar",
    });

    await user.click(pendingButton);

    expect(pendingButton).toHaveAttribute("aria-pressed", "true");
    await waitFor(() =>
      expect(within(table).queryByText("María López")).not.toBeInTheDocument(),
    );
    expect(getAllSales.mock.lastCall?.[0]).toEqual({
      startDate: BOGOTA_TODAY,
      endDate: BOGOTA_TODAY,
      status: "PENDING",
    });
    expect(within(table).getByText("Carlos Ruiz")).toBeInTheDocument();

    await user.click(pendingButton);

    expect(pendingButton).toHaveAttribute("aria-pressed", "false");
    expect(await within(table).findByText("María López")).toBeInTheDocument();
  });

  it("marks the totals busy, like the table, while new filters load", async () => {
    let resolvePendingSales: (sales: SaleSummaryOutput[]) => void = () => {};
    getAllSales.mockImplementation((filters: { status?: string }) =>
      filters.status === "PENDING"
        ? new Promise<SaleSummaryOutput[]>((resolve) => {
            resolvePendingSales = resolve;
          })
        : Promise.resolve(testSales),
    );

    const { user } = renderPage();

    await screen.findByRole("table", { name: "Lista de ventas del día" });
    expect(getTotalsRegion()).toHaveAttribute("aria-busy", "false");

    await user.click(screen.getByRole("button", { name: "Pendiente de cobrar" }));

    // Previous figures are still shown: they must not look current.
    await waitFor(() =>
      expect(getTotalsRegion()).toHaveAttribute("aria-busy", "true"),
    );

    resolvePendingSales(
      testSales.filter((sale) => sale.status === "PENDING"),
    );

    await waitFor(() =>
      expect(getTotalsRegion()).toHaveAttribute("aria-busy", "false"),
    );
    expect(within(getTotalsRegion()).getByText(money(20_000))).toBeInTheDocument();
  });

  it("shows that customer names are loading instead of «Cliente no disponible»", async () => {
    getCustomers.mockReturnValue(new Promise(() => {}));

    renderPage();

    const table = await screen.findByRole("table", {
      name: "Lista de ventas del día",
    });

    expect(within(table).getAllByText("Cargando cliente…")).toHaveLength(2);
    expect(
      within(table).queryByText("Cliente no disponible"),
    ).not.toBeInTheDocument();
  });

  it("warns when the customer names fail to load and lets the user retry", async () => {
    getCustomers
      .mockRejectedValueOnce(new Error("network down"))
      .mockResolvedValue(testCustomers);

    const { user } = renderPage();

    const notice = await screen.findByRole("status", {
      name: "No pudimos cargar los nombres de los clientes",
    });
    // The sales themselves are still listed.
    expect(
      screen.getByRole("table", { name: "Lista de ventas del día" }),
    ).toBeInTheDocument();

    await user.click(within(notice).getByRole("button", { name: "Reintentar" }));

    expect(await screen.findByText("María López")).toBeInTheDocument();
    expect(
      screen.queryByRole("status", {
        name: "No pudimos cargar los nombres de los clientes",
      }),
    ).not.toBeInTheDocument();
  });

  it("the «#» of each sale links to its detail", async () => {
    renderPage();

    const table = await screen.findByRole("table", {
      name: "Lista de ventas del día",
    });
    const saleLink = within(table).getByRole("link", {
      name: "Ver venta V-000045",
    });

    expect(saleLink).toHaveAttribute("href", "/ventas/sale-1");
    expect(saleLink).toHaveTextContent("V-000045");
  });

  describe("search by sale number", () => {
    function getNumberInput() {
      return screen.getByRole("textbox", { name: "Número de venta" });
    }

    it("opens the sale of any day by its number", async () => {
      findSaleByNumber.mockResolvedValue(buildSale({ id: "old-sale" }));
      const { user } = renderPage();

      await user.type(getNumberInput(), "v-45{Enter}");

      expect(await screen.findByTestId("other-route")).toBeInTheDocument();
      expect(findSaleByNumber).toHaveBeenCalledWith(45);
    });

    it("says when no sale has that number and clears it on typing", async () => {
      findSaleByNumber.mockResolvedValue(null);
      const { user } = renderPage();

      await user.type(getNumberInput(), "999");
      await user.click(screen.getByRole("button", { name: "Buscar venta" }));

      expect(
        await screen.findByText("No existe la venta V-000999."),
      ).toBeInTheDocument();
      expect(getNumberInput()).toBeInvalid();

      await user.type(getNumberInput(), "9");
      expect(getNumberInput()).toBeValid();
    });

    it("rejects an invalid number without asking the server", async () => {
      const { user } = renderPage();

      await user.type(getNumberInput(), "abc{Enter}");

      expect(
        screen.getByText("Escribe un número de venta, por ejemplo V-000045."),
      ).toBeInTheDocument();
      expect(findSaleByNumber).not.toHaveBeenCalled();
    });

    it("explains a failed search and lets the user try again", async () => {
      findSaleByNumber.mockRejectedValueOnce(
        new AxiosError("Request failed", "ERR_BAD_RESPONSE", undefined, null, {
          status: 500,
          statusText: "",
          data: {},
          headers: {},
          config: { headers: new AxiosHeaders() },
        }),
      );
      findSaleByNumber.mockResolvedValue(buildSale());
      const { user } = renderPage();

      await user.type(getNumberInput(), "45{Enter}");
      expect(
        await screen.findByText("No se pudo buscar la venta. Inténtalo de nuevo."),
      ).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "Buscar venta" }));
      expect(await screen.findByTestId("other-route")).toBeInTheDocument();
    });
  });

  it("R1: a failed refresh keeps the known customer names and shows no warning", async () => {
    const { queryClient } = renderPage();

    const table = await screen.findByRole("table", {
      name: "Lista de ventas del día",
    });
    expect(await within(table).findByText("María López")).toBeInTheDocument();

    getCustomers.mockRejectedValue(new Error("network down"));
    await queryClient.refetchQueries({ queryKey: ["customers"] });

    await waitFor(() =>
      expect(queryClient.getQueryState(["customers"])?.status).toBe("error"),
    );
    expect(within(table).getByText("María López")).toBeInTheDocument();
    expect(
      screen.queryByRole("status", {
        name: "No pudimos cargar los nombres de los clientes",
      }),
    ).not.toBeInTheDocument();
  });

  it("filters by user on the client and by cash register on the server", async () => {
    const { user } = renderPage();

    const table = await screen.findByRole("table", {
      name: "Lista de ventas del día",
    });

    await user.click(
      screen.getByRole("combobox", { name: "Filtrar por usuario" }),
    );
    await user.click(
      await screen.findByRole("option", { name: "Usuario USER-2" }),
    );
    await user.click(screen.getByRole("combobox", { name: "Filtrar por caja" }));
    const cashRegisterOptions = await screen.findAllByRole("option");
    await user.click(cashRegisterOptions[1]);
    await user.click(screen.getByRole("button", { name: "Filtrar" }));

    await waitFor(() =>
      expect(getAllSales.mock.lastCall?.[0]).toEqual({
        startDate: BOGOTA_TODAY,
        endDate: BOGOTA_TODAY,
        cashRegisterId: "cash-1",
      }),
    );
    await waitFor(() =>
      expect(within(table).queryByText("María López")).not.toBeInTheDocument(),
    );
    expect(within(table).getByText("Carlos Ruiz")).toBeInTheDocument();
    expect(within(getTotalsRegion()).getByText("1")).toBeInTheDocument();
  });

  it("offers only the cash registers open on the picked day", async () => {
    // Noon of December 9 in Bogota.
    vi.setSystemTime(new Date("2026-12-09T17:00:00Z"));
    getCashRegisters.mockResolvedValue([
      {
        id: "cash-a",
        registerNumber: 12,
        initialAmount: 0,
        openedAt: "2026-12-10T13:00:00Z",
        closedAt: "2026-12-10T22:00:00Z",
      },
      {
        id: "cash-b",
        registerNumber: 12,
        initialAmount: 0,
        openedAt: "2026-12-10T04:30:00Z",
        closedAt: "2026-12-10T15:00:00Z",
      },
      {
        id: "cash-c",
        registerNumber: 12,
        initialAmount: 0,
        openedAt: "2026-12-08T14:00:00Z",
        closedAt: null,
      },
    ]);
    const { user } = renderPage();
    await screen.findByRole("table", { name: "Lista de ventas del día" });

    await user.click(screen.getByRole("combobox", { name: "Filtrar por caja" }));

    const options = await screen.findAllByRole("option");
    expect(options.map((option) => option.textContent)).toEqual([
      "Todas las cajas",
      `C-0012 · ${formatDateTime(new Date("2026-12-10T04:30:00Z"))} · Cerrada`,
      `C-0012 · ${formatDateTime(new Date("2026-12-08T14:00:00Z"))}`,
    ]);
  });

  it("keeps the picked cash register when it was also open on the new day", async () => {
    // Noon of December 10 in Bogota.
    vi.setSystemTime(new Date("2026-12-10T17:00:00Z"));
    getCashRegisters.mockResolvedValue([
      {
        id: "cash-b",
        registerNumber: 12,
        initialAmount: 0,
        openedAt: "2026-12-10T04:30:00Z",
        closedAt: "2026-12-10T15:00:00Z",
      },
    ]);
    const { user } = renderPage();
    await screen.findByRole("table", { name: "Lista de ventas del día" });

    await user.click(screen.getByRole("combobox", { name: "Filtrar por caja" }));
    await user.click(
      await screen.findByRole("option", {
        name: `C-0012 · ${formatDateTime(new Date("2026-12-10T04:30:00Z"))} · Cerrada`,
      }),
    );
    await user.click(screen.getByRole("button", { name: /^Fecha / }));
    const previousDay = (await screen.findAllByRole("gridcell"))
      .map((cell) => cell.querySelector("button"))
      .find((button) => button?.textContent === "9");
    await user.click(previousDay as HTMLButtonElement);
    await user.click(screen.getByRole("button", { name: "Filtrar" }));

    await waitFor(() =>
      expect(getAllSales.mock.lastCall?.[0]).toEqual({
        startDate: "2026-12-09",
        endDate: "2026-12-09",
        cashRegisterId: "cash-b",
      }),
    );
  });

  it("does not claim there were no cash registers when the history fails", async () => {
    getCashRegisters.mockRejectedValue(new Error("offline"));
    const { queryClient } = renderPage();
    await screen.findByRole("table", { name: "Lista de ventas del día" });

    await waitFor(() =>
      expect(
        queryClient.getQueryState(queryKeys.cashRegisters.history())?.status,
      ).toBe("error"),
    );

    expect(
      screen.getByRole("combobox", { name: "Filtrar por caja" }),
    ).toBeDisabled();
  });

  it("I-1: clicking the selected day again keeps the date, so the request stays bounded", async () => {
    const { user } = renderPage();

    await screen.findByRole("table", { name: "Lista de ventas del día" });
    await user.click(screen.getByRole("button", { name: /^Fecha / }));
    const selectedDay = (await screen.findAllByRole("gridcell"))
      .map((cell) => cell.querySelector("button"))
      .find((button) => button?.textContent === "7");
    await user.click(selectedDay as HTMLButtonElement);
    await user.click(screen.getByRole("button", { name: "Filtrar" }));

    // Same request: «Filtrar» reloads it once, with the same day.
    await waitFor(() => expect(getAllSales).toHaveBeenCalledTimes(2));
    for (const [filters] of getAllSales.mock.calls) {
      expect(filters).toMatchObject({
        startDate: BOGOTA_TODAY,
        endDate: BOGOTA_TODAY,
      });
    }
  });

  it("shows a table-shaped skeleton while loading", async () => {
    getAllSales.mockReturnValue(new Promise(() => {}));

    renderPage();

    expect(
      await screen.findByRole("status", { name: "Cargando ventas" }),
    ).toHaveAttribute("aria-busy", "true");
    expect(
      screen.getByRole("combobox", { name: "Filtrar por estado" }),
    ).toBeInTheDocument();
  });

  it("empty day: offers to look at the previous day", async () => {
    getAllSales.mockResolvedValue([]);

    const { user } = renderPage();

    expect(
      await screen.findByText("Sin ventas este día", {
        selector: "[data-slot='empty-title']",
      }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Ver el día anterior" }));

    await waitFor(() =>
      expect(getAllSales.mock.lastCall?.[0]).toEqual({
        startDate: "2026-12-06",
        endDate: "2026-12-06",
      }),
    );
  });

  it("empty with filters: offers to clear them", async () => {
    getAllSales.mockResolvedValue([]);

    const { user } = renderPage();

    await user.click(
      await screen.findByRole("button", { name: "Pendiente de cobrar" }),
    );

    expect(
      await screen.findByText("Sin ventas con estos filtros", {
        selector: "[data-slot='empty-title']",
      }),
    ).toBeInTheDocument();

    const emptyState = screen
      .getByText("Sin ventas con estos filtros", {
        selector: "[data-slot='empty-title']",
      })
      .closest("[data-slot='empty']") as HTMLElement;
    await user.click(
      within(emptyState).getByRole("button", { name: "Limpiar filtros" }),
    );

    await waitFor(() =>
      expect(getAllSales.mock.lastCall?.[0]).toEqual({
        startDate: BOGOTA_TODAY,
        endDate: BOGOTA_TODAY,
      }),
    );
  });

  it("shows the error with «Reintentar» and recovers", async () => {
    getAllSales
      .mockRejectedValueOnce(new Error("network down"))
      .mockResolvedValue(testSales);

    const { user } = renderPage();

    const alert = await screen.findByRole("alert");
    expect(
      within(alert).getByRole("heading", {
        name: "No pudimos cargar las ventas",
      }),
    ).toBeInTheDocument();

    await user.click(within(alert).getByRole("button", { name: "Reintentar" }));

    expect(await screen.findByText("María López")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("keeps the filters usable after an error so another query can be made", async () => {
    getAllSales
      .mockRejectedValueOnce(new Error("network down"))
      .mockResolvedValue(testSales);

    const { user } = renderPage();

    await screen.findByRole("alert");

    expect(
      screen.getByRole("combobox", { name: "Filtrar por estado" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Filtrar" }));

    expect(await screen.findByText("María López")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
