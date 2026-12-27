import { screen, within } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import { Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useAuthStore } from "@/features/auth";
import { renderWithProviders } from "@/shared/test/render";
import { formatCurrency } from "@/shared/utils/format";

import { parseSaleDetailResponse } from "../api/sale-response";
import {
  buildCancelledSaleDetailPayload,
  buildSaleDetailPayload,
} from "../test/sale-detail-fixtures";
import { SaleDetailPage } from "./sale-detail-page";

const { getSaleById, getCustomerById, getOpenCashRegister } = vi.hoisted(
  () => ({
    getSaleById: vi.fn(),
    getCustomerById: vi.fn(),
    getOpenCashRegister: vi.fn(),
  }),
);

vi.mock("@/features/cash-register/api/cash-register.api", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("@/features/cash-register/api/cash-register.api")
  >()),
  getOpenCashRegister,
}));

vi.mock("@/features/sales/api/sale.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/sales/api/sale.api")>()),
  getSaleById,
}));

vi.mock("@/features/customers/api/customer.api", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("@/features/customers/api/customer.api")
  >()),
  getCustomerById,
}));

const customer = {
  id: "customer-1",
  firstName: "María",
  lastName: "López",
  email: "maria@fitium.app",
  phone: null,
  status: true,
};

function buildSale(overrides: Record<string, unknown> = {}) {
  return parseSaleDetailResponse(buildSaleDetailPayload(overrides));
}

function buildHttpError(status: number, message: string) {
  return new AxiosError(message, "ERR_BAD_REQUEST", undefined, null, {
    status,
    statusText: "",
    headers: {},
    config: { headers: new AxiosHeaders() },
    data: { success: false, message },
  });
}

function money(amount: number) {
  return formatCurrency(amount).replace(/\s/g, " ");
}

function renderPage(route = "/ventas/sale-1") {
  return renderWithProviders(
    <Routes>
      <Route path="/ventas/:id" element={<SaleDetailPage />} />
      <Route path="/ventas" element={<h1>Listado de ventas</h1>} />
      <Route path="/clientes/:id" element={<h1>Detalle del cliente</h1>} />
    </Routes>,
    { route },
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  useAuthStore.setState({
    accessToken: "access",
    refreshToken: "refresh",
    user: { id: "user-1", name: "Ana Pérez" },
  });
  getSaleById.mockResolvedValue(buildSale());
  getCustomerById.mockResolvedValue(customer);
  getOpenCashRegister.mockResolvedValue({
    id: "cash-1",
    registerNumber: 12,
    initialAmount: 100_000,
    openedAt: "2026-12-01T13:00:00.000Z",
  });
});

describe("SaleDetailPage - cancel action", () => {
  it("offers «Anular venta» while the sale's register is open", async () => {
    renderPage();

    expect(
      await screen.findByRole("link", { name: "Anular venta" }),
    ).toHaveAttribute("href", "/ventas/sale-1/anular");
  });

  it("keeps the action's place with a placeholder while the register is checked", async () => {
    let resolveOpenRegister: (register: unknown) => void = () => {};
    getOpenCashRegister.mockReturnValue(
      new Promise((resolve) => {
        resolveOpenRegister = resolve;
      }),
    );

    renderPage();

    expect(
      await screen.findByRole("status", {
        name: "Comprobando si se puede anular la venta",
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Anular venta" }),
    ).not.toBeInTheDocument();

    resolveOpenRegister({
      id: "cash-1",
      registerNumber: 12,
      initialAmount: 100_000,
      openedAt: "2026-12-01T13:00:00.000Z",
    });

    expect(
      await screen.findByRole("link", { name: "Anular venta" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("status", {
        name: "Comprobando si se puede anular la venta",
      }),
    ).not.toBeInTheDocument();
  });

  it("does not offer it for a cancelled sale nor checks the register", async () => {
    getSaleById.mockResolvedValue(
      parseSaleDetailResponse(buildCancelledSaleDetailPayload()),
    );

    renderPage();

    await screen.findByRole("region", { name: "Anulación" });
    expect(
      screen.queryByRole("link", { name: "Anular venta" }),
    ).not.toBeInTheDocument();
    expect(getOpenCashRegister).not.toHaveBeenCalled();
  });

  it("explains why it cannot be cancelled once its register is closed", async () => {
    getOpenCashRegister.mockResolvedValue(null);

    renderPage();

    expect(
      await screen.findByText(
        "Ya no se puede anular: la caja en la que se registró se cerró.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Anular venta" }),
    ).not.toBeInTheDocument();
  });

  it("says when it could not check the register and lets the user check again", async () => {
    getOpenCashRegister.mockRejectedValueOnce(new Error("offline"));

    const { user } = renderPage();

    expect(
      await screen.findByText("No pudimos comprobar si se puede anular."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Comprobar de nuevo" }));

    expect(
      await screen.findByRole("link", { name: "Anular venta" }),
    ).toBeInTheDocument();
  });
});

describe("SaleDetailPage - register payment action", () => {
  it("offers «Registrar abono» for a pending installments sale while a register is open", async () => {
    getOpenCashRegister.mockResolvedValue({
      id: "cash-9",
      registerNumber: 12,
      initialAmount: 100_000,
      openedAt: "2026-12-08T13:00:00.000Z",
    });

    renderPage();

    expect(
      await screen.findByRole("link", { name: "Registrar abono" }),
    ).toHaveAttribute("href", "/ventas/sale-1/abono");
  });

  it("shows a single «Comprobar de nuevo» when the register cannot be checked", async () => {
    getOpenCashRegister.mockRejectedValue(new Error("offline"));

    renderPage();

    expect(
      await screen.findByText("No pudimos comprobar si se puede anular."),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: "Comprobar de nuevo" }),
    ).toHaveLength(1);
  });

  it("explains that a register must be open and links to open one", async () => {
    getOpenCashRegister.mockResolvedValue(null);

    renderPage();

    expect(
      await screen.findByText("Para registrar un abono, primero abre la caja."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Abrir caja" })).toHaveAttribute(
      "href",
      "/abrir",
    );
    expect(
      screen.queryByRole("link", { name: "Registrar abono" }),
    ).not.toBeInTheDocument();
  });

  it.each([
    ["a cash sale", { paymentType: "CASH", status: "PAID", pendingBalance: 0 }],
    ["a paid sale", { status: "PAID", pendingBalance: 0 }],
    [
      "a cancelled sale",
      {
        status: "CANCELLED",
        cancelledAt: "2026-12-03T14:30:00.000Z",
        cancelledById: "user-1",
        cancellationReason: "Venta duplicada",
      },
    ],
  ])("does not offer it for %s", async (_saleKind, overrides) => {
    getSaleById.mockResolvedValue(buildSale(overrides));

    renderPage();

    expect(
      await screen.findByRole("heading", { name: "Pagos registrados" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Registrar abono" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/Para registrar un abono/)).not.toBeInTheDocument();
  });
});

describe("SaleDetailPage - success", () => {
  it("names whoever made and cancelled the sale, not only the signed-in user", async () => {
    getSaleById.mockResolvedValue(
      parseSaleDetailResponse(
        buildCancelledSaleDetailPayload({
          userId: "user-2",
          userName: "LUIS GÓMEZ",
          cancelledById: "user-3",
          cancelledByName: "carla ruiz",
        }),
      ),
    );
    renderPage();

    expect(await screen.findByText("Luis Gómez")).toBeInTheDocument();
    expect(screen.getByText("Carla Ruiz")).toBeInTheDocument();
    expect(screen.queryByText(/^Usuario /)).not.toBeInTheDocument();
  });

  it("shows customer, attendee, register, lines, payments and totals", async () => {
    renderPage();

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Detalle de venta V-000045",
      }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("link", { name: "María López" }),
    ).toHaveAttribute("href", "/clientes/customer-1");
    expect(getCustomerById).toHaveBeenCalledWith("customer-1");
    expect(screen.getByText("Ana Pérez")).toBeInTheDocument();
    expect(screen.getByText("C-0012")).toBeInTheDocument();
    expect(screen.getByText("Abonos")).toBeInTheDocument();
    expect(screen.getByText("Pendiente")).toBeInTheDocument();

    const lines = screen.getByRole("table", { name: "Líneas de la venta" });
    expect(within(lines).getByText("Proteína")).toBeInTheDocument();
    expect(within(lines).getByText("2")).toBeInTheDocument();
    expect(within(lines).getAllByText(money(50_000)).length).toBeGreaterThan(0);

    const payments = screen.getByRole("table", {
      name: "Historial de pagos de la venta",
    });
    const paymentRows = within(payments).getAllByRole("row").slice(1);
    // Newest payment first.
    expect(within(paymentRows[0]).getByText("Tarjeta")).toBeInTheDocument();
    expect(within(paymentRows[1]).getByText("Efectivo")).toBeInTheDocument();

    const totals = screen.getByRole("region", { name: "Totales" });
    expect(within(totals).getByText(money(130_000))).toBeInTheDocument();
    expect(within(totals).getByText(money(80_000))).toBeInTheDocument();
    expect(within(totals).getByText(money(50_000))).toBeInTheDocument();

    expect(
      screen.getByRole("link", { name: "Volver a ventas" }),
    ).toHaveAttribute("href", "/ventas");
    // Actions are covered by «cancel action» and «register payment action».
    expect(
      screen.queryByRole("region", { name: "Anulación" }),
    ).not.toBeInTheDocument();
  });

  it("shows the membership with its last access day (endDate is exclusive)", async () => {
    renderPage();

    const memberships = await screen.findByRole("region", {
      name: "Membresía de la venta",
    });

    expect(within(memberships).getByText("Plan mensual")).toBeInTheDocument();
    expect(
      within(memberships).getByText("01 de diciembre de 2026"),
    ).toHaveAttribute("datetime", "2026-12-01");
    expect(
      within(memberships).getByText("31 de diciembre de 2026"),
    ).toHaveAttribute("datetime", "2026-12-31");
    expect(within(memberships).getByText("Estado").nextSibling).toHaveTextContent(
      "Activa",
    );
    expect(
      within(memberships).getByText("Último día con acceso"),
    ).toBeInTheDocument();
  });

  it("M-1: a cancelled membership says so and does not promise access", async () => {
    getSaleById.mockResolvedValue(
      parseSaleDetailResponse(
        buildCancelledSaleDetailPayload({
          memberships: [
            {
              ...buildSaleDetailPayload().memberships[0],
              status: "CANCELLED",
            },
          ],
        }),
      ),
    );

    renderPage();

    const memberships = await screen.findByRole("region", {
      name: "Membresía de la venta",
    });

    expect(within(memberships).getByText("Estado").nextSibling).toHaveTextContent(
      "Cancelada",
    );
    expect(
      within(memberships).queryByText("Último día con acceso"),
    ).not.toBeInTheDocument();
    expect(
      within(memberships).getByText("Fin previsto").nextSibling,
    ).toHaveTextContent("31 de diciembre de 2026");
  });

  it("shows when and why a cancelled sale was cancelled", async () => {
    getSaleById.mockResolvedValue(
      parseSaleDetailResponse(buildCancelledSaleDetailPayload()),
    );

    renderPage();

    const cancellation = await screen.findByRole("region", {
      name: "Anulación",
    });

    expect(
      within(cancellation).getByText("Cliente pidió la devolución"),
    ).toBeInTheDocument();
    expect(
      within(cancellation).getByText("Anulada por").nextSibling,
    ).toHaveTextContent("Ana Pérez");
    expect(
      within(cancellation).getByRole("time"),
    ).toHaveAttribute("datetime", "2026-12-03T14:30:00.000Z");
    expect(screen.getByText("Cancelada")).toBeInTheDocument();
  });

  it("I-1: a cancelled sale shows nothing to collect and its payments as excluded from the register", async () => {
    getSaleById.mockResolvedValue(
      parseSaleDetailResponse(buildCancelledSaleDetailPayload()),
    );

    renderPage();

    const totals = await screen.findByRole("region", { name: "Totales" });

    // The backend keeps pendingBalance (50.000) as history: not a debt.
    expect(within(totals).queryByText(money(50_000))).not.toBeInTheDocument();
    expect(within(totals).queryByText("Pagado")).not.toBeInTheDocument();
    expect(
      within(totals).getByText("Saldo por cobrar").nextSibling,
    ).toHaveTextContent("Sin saldo: venta anulada");
    const excludedPayments = within(totals).getByText(
      "Pagos excluidos de la caja",
    ).nextSibling as HTMLElement;
    expect(excludedPayments).toHaveTextContent(money(80_000));
    expect(
      within(excludedPayments).getByText(money(80_000)),
    ).not.toHaveClass("text-success");
    expect(
      within(totals).getByText(
        "Al anular la venta, sus pagos dejan de contar en el efectivo esperado y en el cierre de caja.",
      ),
    ).toBeInTheDocument();
  });

  it("shows «Sin cliente» and does not request a customer for a walk-in sale", async () => {
    getSaleById.mockResolvedValue(buildSale({ customerId: null, memberships: [] }));

    renderPage();

    expect(await screen.findByText("Sin cliente")).toBeInTheDocument();
    expect(getCustomerById).not.toHaveBeenCalled();
    expect(
      screen.queryByRole("region", { name: "Membresía de la venta" }),
    ).not.toBeInTheDocument();
  });

  it("M-3: a customer load failure says so and can be retried, keeping the sale visible", async () => {
    getCustomerById
      .mockRejectedValueOnce(buildHttpError(500, "Error interno del servidor"))
      .mockResolvedValue(customer);

    const { user } = renderPage();

    expect(
      await screen.findByText("No pudimos cargar el cliente"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("table", { name: "Líneas de la venta" }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Reintentar cargar el cliente" }),
    );

    expect(
      await screen.findByRole("link", { name: "María López" }),
    ).toHaveAttribute("href", "/clientes/customer-1");
    expect(getCustomerById).toHaveBeenCalledTimes(2);
  });

  it("M-3: a customer that no longer exists is told apart, without a retry", async () => {
    getCustomerById.mockRejectedValue(
      buildHttpError(404, "Cliente no encontrado"),
    );

    renderPage();

    expect(
      await screen.findByText("El cliente ya no existe"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Reintentar cargar el cliente" }),
    ).not.toBeInTheDocument();
  });

  it("explains empty lines and payments", async () => {
    getSaleById.mockResolvedValue(
      buildSale({ items: [], payments: [], memberships: [] }),
    );

    renderPage();

    expect(
      await screen.findByRole("heading", { name: "Sin líneas registradas" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Sin pagos registrados" }),
    ).toBeInTheDocument();
  });
});

describe("SaleDetailPage - loading, not found and error", () => {
  it("shows a skeleton while the sale loads", async () => {
    getSaleById.mockReturnValue(new Promise(() => {}));

    renderPage();

    expect(
      await screen.findByRole("status", { name: "Cargando la venta" }),
    ).toBeInTheDocument();
  });

  it("shows a not-found state with a way back when the sale does not exist", async () => {
    getSaleById.mockRejectedValue(buildHttpError(404, "Venta no encontrada"));

    renderPage();

    expect(
      await screen.findByRole("heading", { name: "No encontramos esta venta" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir a ventas" })).toHaveAttribute(
      "href",
      "/ventas",
    );
    expect(
      screen.queryByRole("button", { name: "Reintentar" }),
    ).not.toBeInTheDocument();
  });

  it("treats an id that is not valid (400) as not found", async () => {
    getSaleById.mockRejectedValue(
      buildHttpError(400, "El identificador debe ser un UUID válido"),
    );

    renderPage("/ventas/abc");

    expect(
      await screen.findByRole("heading", { name: "No encontramos esta venta" }),
    ).toBeInTheDocument();
    // M-4: the title never echoes an id that is not a real sale.
    expect(
      screen.getByRole("heading", { level: 1, name: "Detalle de venta" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/#ABC/)).not.toBeInTheDocument();
  });

  it("M-4: keeps a generic title while the sale loads", async () => {
    getSaleById.mockReturnValue(new Promise(() => {}));

    renderPage();

    await screen.findByRole("status", { name: "Cargando la venta" });
    expect(
      screen.getByRole("heading", { level: 1, name: "Detalle de venta" }),
    ).toBeInTheDocument();
  });

  it("shows the error with a retry that loads the sale", async () => {
    getSaleById.mockRejectedValueOnce(
      buildHttpError(500, "Error interno del servidor"),
    );

    const { user } = renderPage();

    expect(
      await screen.findByRole("heading", { name: "No pudimos cargar la venta" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Error interno del servidor")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Reintentar" }));

    expect(
      await screen.findByRole("table", { name: "Líneas de la venta" }),
    ).toBeInTheDocument();
    expect(getSaleById).toHaveBeenCalledTimes(2);
  });
});
