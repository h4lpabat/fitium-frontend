import { screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/shared/test/render";

import { CustomerDetail } from "./customer-detail-page";

const { getCustomerHistory, editCustomer, createCustomer, toast } = vi.hoisted(
  () => ({
    getCustomerHistory: vi.fn(),
    editCustomer: vi.fn(),
    createCustomer: vi.fn(),
    toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
  }),
);

vi.mock("@/features/customers/api/customer.api", () => ({
  getCustomerHistory,
  editCustomer,
  createCustomer,
  getCustomerErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

vi.mock("sonner", async (importOriginal) => ({
  ...(await importOriginal<typeof import("sonner")>()),
  toast,
}));

const customer = {
  id: "cus-1",
  firstName: "Lucía",
  lastName: "Fernández",
  email: "lucia@fitium.app",
  phone: "3001234567",
  status: true,
};

const history = {
  customer,
  pendingBalance: 45000,
  currentMembership: {
    id: "mem-1",
    planName: "Plan Mensual",
    startDate: "2026-11-01T12:00:00.000Z",
    endDate: "2026-12-01T12:00:00.000Z",
    status: "ACTIVE" as const,
  },
  sales: [
    {
      id: "sale-2",
      createdAt: "2026-11-10T10:00:00.000Z",
      saleNumber: 45,
      paymentType: "INSTALLMENTS" as const,
      total: 200000,
      pendingBalance: 45000,
      status: "PENDING" as const,
    },
    {
      id: "sale-1",
      createdAt: "2026-11-20T15:30:00.000Z",
      saleNumber: 45,
      paymentType: "CASH" as const,
      total: 120000,
      pendingBalance: 0,
      status: "PAID" as const,
    },
  ],
};

function renderDetail() {
  return renderWithProviders(<CustomerDetail />, {
    route: "/clientes/cus-1",
    path: "/clientes/:id",
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  getCustomerHistory.mockResolvedValue(history);
});

describe("CustomerDetail - historial", () => {
  it("muestra los datos del cliente, el saldo, la membresía y las ventas", async () => {
    renderDetail();

    expect(await screen.findByText("Lucía Fernández")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Datos del cliente" }),
    ).toBeInTheDocument();
    expect(screen.getByText("lucia@fitium.app")).toBeInTheDocument();
    expect(screen.getByText("3001234567")).toBeInTheDocument();
    expect(screen.getByText("Activo")).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: "Saldo pendiente" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/45\.000/).length).toBeGreaterThan(0);
    expect(screen.getByText("Por cobrar")).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: "Membresía vigente" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Plan mensual")).toBeInTheDocument();
    expect(screen.getByText("Activa")).toBeInTheDocument();

    const salesTable = screen.getByRole("table", {
      name: "Historial de ventas del cliente",
    });
    expect(within(salesTable).getAllByText("V-000045")).toHaveLength(2);
    expect(within(salesTable).getByText("Contado")).toBeInTheDocument();
    expect(within(salesTable).getByText("Cuotas")).toBeInTheDocument();
    expect(within(salesTable).getByText("Pagada")).toBeInTheDocument();
    expect(within(salesTable).getByText("Pendiente")).toBeInTheDocument();
    expect(
      within(salesTable).getAllByRole("button", {
        name: /Ver detalles de la venta/,
      }),
    ).toHaveLength(2);

    expect(
      screen.getByRole("link", { name: /Volver a clientes/ }),
    ).toHaveAttribute("href", "/clientes");
  });

  it("shows membership calendar days as sent by the server, with the last day of access", async () => {
    // The backend sends calendar days at 00:00Z and endDate is exclusive
    // (the first day without access).
    getCustomerHistory.mockResolvedValue({
      ...history,
      currentMembership: {
        ...history.currentMembership,
        startDate: "2026-11-06T00:00:00.000Z",
        endDate: "2026-12-07T00:00:00.000Z",
      },
    });
    renderDetail();

    const membershipTable = await screen.findByRole("table", {
      name: "Membresía vigente del cliente",
    });
    expect(
      within(membershipTable).getByRole("columnheader", {
        name: "Válida hasta",
      }),
    ).toBeInTheDocument();
    expect(
      within(membershipTable).getByText("06 de noviembre de 2026"),
    ).toBeInTheDocument();
    expect(
      within(membershipTable).getByText("06 de diciembre de 2026"),
    ).toBeInTheDocument();
  });

  it("titula la página con el nombre del cliente, antes de las secciones", async () => {
    renderDetail();

    const pageHeading = await screen.findByRole("heading", {
      level: 1,
      name: "Historial de Lucía Fernández",
    });
    expect(document.title).toContain("Historial de Lucía Fernández");

    const headings = screen.getAllByRole("heading");
    expect(headings[0]).toBe(pageHeading);
    expect(
      headings.slice(1).every((heading) => heading.tagName === "H2"),
    ).toBe(true);
  });

  it("usa un título genérico mientras carga", async () => {
    getCustomerHistory.mockReturnValue(new Promise(() => {}));
    renderDetail();

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Historial del cliente",
      }),
    ).toBeInTheDocument();
  });

  it("abre el detalle de una venta y devuelve el foco al cerrar", async () => {
    const { user } = renderDetail();
    await screen.findByText("Lucía Fernández");

    const triggers = await screen.findAllByRole("button", {
      name: /Ver detalles de la venta/,
    });
    const trigger = triggers[0];
    await user.click(trigger);

    const dialog = await screen.findByRole("dialog", {
      name: "Detalle de la venta",
    });
    expect(within(dialog).getByText("Cuotas")).toBeInTheDocument();
    expect(within(dialog).getAllByText("Pendiente").length).toBeGreaterThan(0);
    expect(within(dialog).getByText("V-000045")).toBeInTheDocument();
    expect(
      within(dialog).getAllByText(/45\.000/).length,
    ).toBeGreaterThan(0);
    expect(
      within(dialog).getByRole("link", { name: "Registrar abono" }),
    ).toHaveAttribute("href", "/ventas/sale-2/abono");

    await user.click(
      within(dialog).getAllByRole("button", { name: "Cerrar" })[0],
    );

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("offers «Registrar abono» in the dialog of a pending installments sale", async () => {
    const { user } = renderDetail();
    await screen.findByText("Lucía Fernández");

    const triggers = await screen.findAllByRole("button", {
      name: /Ver detalles de la venta/,
    });
    await user.click(triggers[0]);

    const dialog = await screen.findByRole("dialog", {
      name: "Detalle de la venta",
    });
    expect(within(dialog).getByText("V-000045")).toBeInTheDocument();
    expect(
      within(dialog).getByRole("link", { name: "Registrar abono" }),
    ).toHaveAttribute("href", "/ventas/sale-2/abono");
  });

  it("does not offer «Registrar abono» for a paid cash sale", async () => {
    const { user } = renderDetail();
    await screen.findByText("Lucía Fernández");

    const triggers = await screen.findAllByRole("button", {
      name: /Ver detalles de la venta/,
    });
    await user.click(triggers[1]);

    const dialog = await screen.findByRole("dialog", {
      name: "Detalle de la venta",
    });
    expect(within(dialog).getByText("V-000045")).toBeInTheDocument();
    expect(
      within(dialog).queryByRole("link", { name: "Registrar abono" }),
    ).not.toBeInTheDocument();
  });

  it("edita los datos del cliente y devuelve el foco al botón", async () => {
    editCustomer.mockResolvedValue({ ...customer, firstName: "Laura" });
    const { user } = renderDetail();
    await screen.findByText("Lucía Fernández");

    const editButton = screen.getByRole("button", { name: "Editar datos" });
    await user.click(editButton);

    const dialog = await screen.findByRole("dialog", {
      name: "Editar cliente",
    });
    const firstName = within(dialog).getByLabelText("Nombre");
    expect(firstName).toHaveValue("Lucía");
    expect(within(dialog).getByLabelText("Correo (opcional)")).toHaveValue(
      "lucia@fitium.app",
    );
    expect(within(dialog).getByLabelText("Celular (opcional)")).toHaveValue(
      "3001234567",
    );

    await user.clear(firstName);
    await user.type(firstName, "Laura");
    await user.click(
      within(dialog).getByRole("button", { name: "Guardar cambios" }),
    );

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(editCustomer).toHaveBeenCalledWith("cus-1", {
      firstName: "Laura",
      lastName: "Fernández",
      email: "lucia@fitium.app",
      phone: "3001234567",
    });
    await waitFor(() => expect(getCustomerHistory).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(editButton).toHaveFocus());
  });

  it("muestra los vacíos cuando no hay membresía ni ventas", async () => {
    getCustomerHistory.mockResolvedValue({
      ...history,
      pendingBalance: 0,
      currentMembership: null,
      sales: [],
    });

    renderDetail();

    expect(await screen.findByText("Lucía Fernández")).toBeInTheDocument();
    expect(screen.getByText("Sin membresía vigente")).toBeInTheDocument();
    expect(screen.getByText("Sin ventas registradas")).toBeInTheDocument();
    expect(screen.getByText("Al día")).toBeInTheDocument();
    expect(
      screen.queryByRole("table", {
        name: "Historial de ventas del cliente",
      }),
    ).not.toBeInTheDocument();
  });

  it("muestra la carga y el error con opción de volver", async () => {
    getCustomerHistory.mockReturnValue(new Promise(() => {}));
    const { unmount } = renderDetail();
    expect(await screen.findByText("Cargando el cliente")).toBeInTheDocument();
    unmount();

    getCustomerHistory.mockRejectedValue(new Error("boom"));
    renderDetail();

    expect(
      await screen.findByText("No pudimos cargar el cliente"),
    ).toBeInTheDocument();
    expect(screen.getByText("boom")).toBeInTheDocument();
    expect(
      within(screen.getByRole("alert")).getByRole("link", {
        name: /Volver a clientes/,
      }),
    ).toHaveAttribute("href", "/clientes");
  });
});

describe("CustomerDetail - new sale", () => {
  it("starts a sale for this customer", async () => {
    renderDetail();

    expect(
      await screen.findByRole("link", { name: "Nueva venta" }),
    ).toHaveAttribute("href", "/ventas/nueva?cliente=cus-1");
  });

  it("does not offer it for an inactive customer and says why", async () => {
    getCustomerHistory.mockResolvedValue({
      ...history,
      customer: { ...customer, status: false },
    });
    renderDetail();

    expect(
      await screen.findByText(/Para venderle, primero actívalo/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Nueva venta" }),
    ).not.toBeInTheDocument();
  });
});
