import { screen, waitFor, within } from "@testing-library/react";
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
import { CancelSalePage } from "./cancel-sale-page";
import { SaleDetailPage } from "./sale-detail-page";

const { getSaleById, cancelSale, getOpenCashRegister, getCustomerById } =
  vi.hoisted(() => ({
    getSaleById: vi.fn(),
    cancelSale: vi.fn(),
    getOpenCashRegister: vi.fn(),
    getCustomerById: vi.fn(),
  }));

vi.mock("@/features/sales/api/sale.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/sales/api/sale.api")>()),
  getSaleById,
}));

vi.mock("@/features/sales/api/cancel-sale.api", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("@/features/sales/api/cancel-sale.api")
  >()),
  cancelSale,
}));

vi.mock("@/features/cash-register/api/cash-register.api", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("@/features/cash-register/api/cash-register.api")
  >()),
  getOpenCashRegister,
}));

vi.mock("@/features/customers/api/customer.api", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("@/features/customers/api/customer.api")
  >()),
  getCustomerById,
}));

vi.mock("sonner", async (importOriginal) => ({
  ...(await importOriginal<typeof import("sonner")>()),
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}));

const activeSale = parseSaleDetailResponse(buildSaleDetailPayload());
const cancelledSale = parseSaleDetailResponse(
  buildCancelledSaleDetailPayload({ cancellationReason: "Venta duplicada" }),
);
const openRegister = {
  id: "cash-1",
  registerNumber: 12,
  initialAmount: 100_000,
  openedAt: "2026-12-01T13:00:00.000Z",
};

function money(amount: number) {
  return formatCurrency(amount).replace(/\s/g, " ");
}

function buildHttpError(status: number, code: string, details?: unknown) {
  return new AxiosError("Request failed", "ERR_BAD_REQUEST", undefined, null, {
    status,
    statusText: "",
    headers: {},
    config: { headers: new AxiosHeaders() },
    data: {
      success: false,
      statusCode: status,
      code,
      message: "technical",
      details,
    },
  });
}

function renderPage(route = "/ventas/sale-1/anular") {
  return renderWithProviders(
    <Routes>
      <Route path="/ventas/:id/anular" element={<CancelSalePage />} />
      <Route path="/ventas/:id" element={<SaleDetailPage />} />
      <Route path="/ventas" element={<h1>Listado de ventas</h1>} />
    </Routes>,
    { route },
  );
}

async function findReasonField() {
  return screen.findByRole("textbox", { name: "Motivo de la anulación" });
}

beforeEach(() => {
  vi.clearAllMocks();
  useAuthStore.setState({
    accessToken: "access",
    refreshToken: "refresh",
    user: { id: "user-1", name: "Ana Pérez" },
  });
  getSaleById.mockResolvedValue(activeSale);
  getOpenCashRegister.mockResolvedValue(openRegister);
  getCustomerById.mockResolvedValue({
    id: "customer-1",
    firstName: "María",
    lastName: "López",
    email: null,
    phone: null,
    status: true,
  });
  cancelSale.mockImplementation(async () => {
    getSaleById.mockResolvedValue(cancelledSale);
    return cancelledSale;
  });
});

describe("CancelSalePage", () => {
  it("shows a skeleton of the sale while it loads", () => {
    getSaleById.mockReturnValue(new Promise(() => {}));

    renderPage();

    expect(
      screen.getByRole("status", { name: "Cargando la venta" }),
    ).toBeInTheDocument();
  });

  it("explains what really happens: stock comes back, the membership ends, payments stop counting", async () => {
    renderPage();

    const consequences = await screen.findByRole("region", {
      name: "Qué pasa al anular esta venta",
    });

    expect(within(consequences).getByText("Los productos vendidos vuelven al inventario.")).toBeInTheDocument();
    expect(
      within(consequences).getByText(
        "La membresía de esta venta se cancela y el cliente pierde ese acceso.",
      ),
    ).toBeInTheDocument();
    expect(
      within(consequences).getByText(
        `Los pagos recibidos (${money(80_000)}) quedan en el historial, pero dejan de contar en la caja. El sistema no registra una devolución de dinero al cliente.`,
      ),
    ).toBeInTheDocument();
    expect(
      within(consequences).getByText(
        `El saldo pendiente (${money(50_000)}) ya no se cobrará.`,
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/se retirará el stock/i)).not.toBeInTheDocument();
  });

  it("only lists the consequences that apply to the sale", async () => {
    getSaleById.mockResolvedValue(
      parseSaleDetailResponse(
        buildSaleDetailPayload({
          items: [],
          memberships: [],
          payments: [],
          pendingBalance: 0,
        }),
      ),
    );

    renderPage();

    const consequences = await screen.findByRole("region", {
      name: "Qué pasa al anular esta venta",
    });
    expect(within(consequences).queryByText(/inventario/)).not.toBeInTheDocument();
    expect(within(consequences).queryByText(/membresía/)).not.toBeInTheDocument();
    expect(within(consequences).queryByText(/pagos recibidos/)).not.toBeInTheDocument();
    expect(
      within(consequences).getByText("La anulación no se puede deshacer."),
    ).toBeInTheDocument();
  });

  it("validates the reason when leaving the field and clears the error while correcting it", async () => {
    const { user } = renderPage();

    const reasonField = await findReasonField();
    await user.click(reasonField);
    await user.tab();

    expect(
      await screen.findByText("Escribe el motivo de la anulación."),
    ).toBeInTheDocument();
    expect(reasonField).toHaveAttribute("aria-invalid", "true");

    await user.type(reasonField, "Venta duplicada");

    await waitFor(() =>
      expect(
        screen.queryByText("Escribe el motivo de la anulación."),
      ).not.toBeInTheDocument(),
    );
    expect(cancelSale).not.toHaveBeenCalled();
  });

  it("does not cancel without a valid reason", async () => {
    const { user } = renderPage();

    await user.type(await findReasonField(), "ab");
    await user.click(screen.getByRole("button", { name: "Anular venta" }));

    expect(
      await screen.findByText("El motivo debe tener al menos 3 caracteres."),
    ).toBeInTheDocument();
    expect(cancelSale).not.toHaveBeenCalled();
  });

  it("sends the cleaned reason once, blocks a second click and shows the progress", async () => {
    let resolveCancellation: (sale: typeof cancelledSale) => void = () => {};
    cancelSale.mockReturnValue(
      new Promise((resolve) => {
        resolveCancellation = resolve;
      }),
    );
    const { user } = renderPage();

    await user.type(await findReasonField(), "  Venta \n duplicada ");
    await user.click(screen.getByRole("button", { name: "Anular venta" }));

    const pendingButton = await screen.findByRole("button", {
      name: "Anulando…",
    });
    expect(pendingButton).toHaveAttribute("aria-disabled", "true");
    await user.click(pendingButton);

    expect(cancelSale).toHaveBeenCalledTimes(1);
    expect(cancelSale).toHaveBeenCalledWith("sale-1", "Venta duplicada");

    getSaleById.mockResolvedValue(cancelledSale);
    resolveCancellation(cancelledSale);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Detalle de venta V-000045" }),
    ).toBeInTheDocument();
  });

  it("goes back to the detail, which shows the cancellation", async () => {
    const { user } = renderPage();

    await user.type(await findReasonField(), "Venta duplicada");
    await user.click(screen.getByRole("button", { name: "Anular venta" }));

    const cancellation = await screen.findByRole("region", {
      name: "Anulación",
    });
    expect(within(cancellation).getByText("Venta duplicada")).toBeInTheDocument();
  });

  it("explains a refusal from the server in plain Spanish, links the later sale and stays on the page", async () => {
    cancelSale.mockRejectedValue(
      buildHttpError(409, "SALE_HAS_LATER_MEMBERSHIP", {
        saleId: "sale-1",
        laterSaleId: "sale-9",
        laterMembershipId: "membership-9",
      }),
    );
    const { user } = renderPage();

    await user.type(await findReasonField(), "Venta duplicada");
    await user.click(screen.getByRole("button", { name: "Anular venta" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("No se pudo anular la venta");
    expect(alert).toHaveTextContent(
      "El cliente tiene la membresía de otra venta más reciente que empieza después de la de esta venta.",
    );
    expect(
      screen.getByRole("link", { name: "Ver la venta más reciente" }),
    ).toHaveAttribute("href", "/ventas/sale-9");
    expect(await findReasonField()).toHaveValue("Venta duplicada");
  });

  it("moves the focus to the new state when the register turned out to be closed (409)", async () => {
    cancelSale.mockRejectedValue(buildHttpError(409, "SALE_CASH_REGISTER_CLOSED"));
    const { user } = renderPage();

    await user.type(await findReasonField(), "Venta duplicada");
    getOpenCashRegister.mockResolvedValue({ ...openRegister, id: "cash-2" });
    await user.click(screen.getByRole("button", { name: "Anular venta" }));

    const closedHeading = await screen.findByRole("heading", {
      name: "Ya no se puede anular esta venta",
    });
    await waitFor(() => expect(document.activeElement).toBe(closedHeading));
    expect(closedHeading).toHaveAttribute("tabindex", "-1");
  });

  it("moves the focus to the new state when the sale was already cancelled (409)", async () => {
    cancelSale.mockRejectedValue(buildHttpError(409, "SALE_ALREADY_CANCELLED"));
    const { user } = renderPage();

    await user.type(await findReasonField(), "Venta duplicada");
    getSaleById.mockResolvedValue(cancelledSale);
    await user.click(screen.getByRole("button", { name: "Anular venta" }));

    const cancelledHeading = await screen.findByRole("heading", {
      name: "Esta venta ya está anulada",
    });
    await waitFor(() => expect(document.activeElement).toBe(cancelledHeading));
  });

  it("does not steal the focus when the page opens directly on a state", async () => {
    getSaleById.mockResolvedValue(cancelledSale);

    renderPage();

    const cancelledHeading = await screen.findByRole("heading", {
      name: "Esta venta ya está anulada",
    });
    expect(document.activeElement).not.toBe(cancelledHeading);
  });

  it("has a way back to the sale that is never the main action", async () => {
    renderPage();

    await findReasonField();
    const backLinks = screen.getAllByRole("link", { name: /volver a la venta/i });
    expect(backLinks[0]).toHaveAttribute("href", "/ventas/sale-1");
  });

  it("does not offer the form for an already cancelled sale", async () => {
    getSaleById.mockResolvedValue(cancelledSale);

    renderPage();

    expect(
      await screen.findByRole("heading", { name: "Esta venta ya está anulada" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver la venta" })).toHaveAttribute(
      "href",
      "/ventas/sale-1",
    );
  });

  it("does not offer the form when the sale's register is already closed", async () => {
    getOpenCashRegister.mockResolvedValue({ ...openRegister, id: "cash-2" });

    renderPage();

    expect(
      await screen.findByRole("heading", { name: "Ya no se puede anular esta venta" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Solo se puede anular mientras siga abierta la caja en la que se registró. Esa caja ya se cerró.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver la venta" })).toHaveAttribute(
      "href",
      "/ventas/sale-1",
    );
  });

  it("lets the user retry when the register cannot be checked", async () => {
    getOpenCashRegister.mockRejectedValueOnce(new Error("offline"));
    const { user } = renderPage();

    await user.click(
      await screen.findByRole("button", { name: "Reintentar" }),
    );

    expect(await findReasonField()).toBeInTheDocument();
  });

  it("says when the sale does not exist", async () => {
    getSaleById.mockRejectedValue(buildHttpError(404, "SALE_NOT_FOUND"));

    renderPage();

    expect(
      await screen.findByRole("heading", { name: "No encontramos esta venta" }),
    ).toBeInTheDocument();
  });

  it("lets the user retry when the sale cannot be loaded", async () => {
    getSaleById.mockRejectedValueOnce(buildHttpError(500, "SALE_FIND_FAILED"));
    const { user } = renderPage();

    await user.click(
      await screen.findByRole("button", { name: "Reintentar" }),
    );

    expect(await findReasonField()).toBeInTheDocument();
  });
});
