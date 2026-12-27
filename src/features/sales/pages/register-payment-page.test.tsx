import { act, screen, waitFor, within } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import { Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useAuthStore } from "@/features/auth";
import { createTestQueryClient, renderWithProviders } from "@/shared/test/render";
import { formatCurrency } from "@/shared/utils/format";

import type { RegisterPaymentOutput } from "../api/register-payment-response";
import { parseSaleDetailResponse } from "../api/sale-response";
import { buildSaleDetailPayload } from "../test/sale-detail-fixtures";
import { RegisterPaymentPage } from "./register-payment-page";
import { SaleDetailPage } from "./sale-detail-page";

const { getSaleById, registerPayment, getOpenCashRegister, getCustomerById } =
  vi.hoisted(() => ({
    getSaleById: vi.fn(),
    registerPayment: vi.fn(),
    getOpenCashRegister: vi.fn(),
    getCustomerById: vi.fn(),
  }));

vi.mock("@/features/sales/api/sale.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/sales/api/sale.api")>()),
  getSaleById,
}));

vi.mock("@/features/sales/api/register-payment.api", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("@/features/sales/api/register-payment.api")
  >()),
  registerPayment,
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

function buildSale(overrides: Record<string, unknown> = {}) {
  return parseSaleDetailResponse(buildSaleDetailPayload(overrides));
}

const pendingSale = buildSale();
const openRegister = {
  id: "cash-9",
  registerNumber: 12,
  initialAmount: 100_000,
  openedAt: "2026-12-08T13:00:00.000Z",
};

function money(amount: number) {
  return formatCurrency(amount).replace(/\s/g, " ");
}

function buildHttpError(status: number, code: string) {
  return new AxiosError("Request failed", "ERR_BAD_REQUEST", undefined, null, {
    status,
    statusText: "",
    headers: {},
    config: { headers: new AxiosHeaders() },
    data: { success: false, statusCode: status, code, message: "technical" },
  });
}

function buildTimeoutError() {
  return new AxiosError("timeout of 15000ms exceeded", "ECONNABORTED", {
    method: "post",
    url: "/payments",
    headers: new AxiosHeaders(),
  });
}

function buildSaleWithNewPayment(
  amount: number,
  method: string,
  registeredBy: { userId?: string; cashRegisterId?: string } = {},
) {
  return buildSale({
    pendingBalance: 50_000 - amount,
    payments: [
      ...buildSaleDetailPayload().payments,
      {
        id: "payment-3",
        saleId: "sale-1",
        cashRegisterId: registeredBy.cashRegisterId ?? "cash-9",
        userId: registeredBy.userId ?? "user-1",
        amount,
        method,
        createdAt: "2026-12-08T15:00:00.000Z",
      },
    ],
  });
}

function buildRegisteredPayment(amount: number): RegisterPaymentOutput {
  return {
    payment: {
      id: "payment-3",
      saleId: "sale-1",
      cashRegisterId: "cash-9",
      userId: "user-1",
      amount,
      method: "TRANSFER",
      createdAt: "2026-12-08T15:00:00.000Z",
    },
    sale: {
      id: "sale-1",
      total: 130_000,
      pendingBalance: 50_000 - amount,
      status: amount === 50_000 ? "PAID" : "PENDING",
    },
  };
}

function renderPage(queryClient = createTestQueryClient()) {
  return renderWithProviders(
    <Routes>
      <Route path="/ventas/:id/abono" element={<RegisterPaymentPage />} />
      <Route path="/ventas/:id" element={<SaleDetailPage />} />
      <Route path="/ventas" element={<h1>Listado de ventas</h1>} />
    </Routes>,
    { route: "/ventas/sale-1/abono", queryClient },
  );
}

async function findAmountField() {
  return screen.findByRole("textbox", { name: "Monto del abono" });
}

beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
  useAuthStore.setState({
    accessToken: "access",
    refreshToken: "refresh",
    user: { id: "user-1", name: "Ana Pérez" },
  });
  getSaleById.mockResolvedValue(pendingSale);
  getOpenCashRegister.mockResolvedValue(openRegister);
  getCustomerById.mockResolvedValue({
    id: "customer-1",
    firstName: "María",
    lastName: "López",
    email: null,
    phone: null,
    status: true,
  });
});

describe("RegisterPaymentPage", () => {
  it("shows a skeleton of the screen while the sale loads", () => {
    getSaleById.mockReturnValue(new Promise(() => {}));

    renderPage();

    expect(
      screen.getByRole("status", { name: "Cargando la venta" }),
    ).toBeInTheDocument();
  });

  it("shows the sale, its customer, its balance and its payments", async () => {
    renderPage();

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Registrar abono a la venta V-000045",
      }),
    ).toBeInTheDocument();
    const balance = await screen.findByRole("region", {
      name: "Saldo de la venta",
    });
    expect(await within(balance).findByText("María López")).toBeInTheDocument();
    expect(within(balance).getByText(money(130_000))).toBeInTheDocument();
    expect(within(balance).getByText(money(50_000))).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Pagos registrados" }),
    ).toBeInTheDocument();
  });

  it("waits for the balance from the server instead of trusting a cached one", async () => {
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(
      ["sales", "detail", "sale-1"],
      buildSale({ pendingBalance: 90_000 }),
    );
    let resolveSale: (sale: typeof pendingSale) => void = () => {};
    getSaleById.mockReturnValue(
      new Promise((resolve) => {
        resolveSale = resolve;
      }),
    );

    renderPage(queryClient);

    expect(
      screen.getByRole("status", { name: "Cargando la venta" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("textbox", { name: "Monto del abono" }),
    ).not.toBeInTheDocument();

    resolveSale(pendingSale);

    await findAmountField();
    expect(
      screen.getByText(`Hasta ${money(50_000)}, el saldo pendiente. En pesos enteros.`),
    ).toBeInTheDocument();
  });

  it("validates the amount when leaving the field and clears the error while correcting it", async () => {
    const { user } = renderPage();

    const amountField = await findAmountField();
    await user.click(amountField);
    await user.tab();

    expect(
      await screen.findByText("Escribe el monto del abono."),
    ).toBeInTheDocument();
    expect(amountField).toHaveAttribute("aria-invalid", "true");

    await user.type(amountField, "60000");
    await user.tab();
    expect(
      await screen.findByText(
        `El abono no puede superar el saldo pendiente (${money(50_000)}).`,
      ),
    ).toBeInTheDocument();

    await user.clear(amountField);
    await user.type(amountField, "20000");
    await user.tab();
    await waitFor(() =>
      expect(screen.queryByText(/no puede superar/)).not.toBeInTheDocument(),
    );
    expect(registerPayment).not.toHaveBeenCalled();
  });

  it("offers only cash and transfer for a new payment, cash by default, and still shows an old card payment", async () => {
    renderPage();

    const methods = await screen.findByRole("radiogroup", {
      name: "Medio de pago",
    });
    expect(within(methods).getAllByRole("radio")).toHaveLength(2);
    expect(within(methods).getByRole("radio", { name: "Efectivo" })).toBeChecked();
    expect(
      within(methods).getByRole("radio", { name: "Transferencia" }),
    ).not.toBeChecked();
    expect(
      within(methods).queryByRole("radio", { name: "Tarjeta" }),
    ).not.toBeInTheDocument();

    const paymentHistory = screen.getByRole("table", {
      name: "Historial de pagos de la venta",
    });
    expect(within(paymentHistory).getByText("Tarjeta")).toBeInTheDocument();
  });

  it("does not register without a valid amount", async () => {
    const { user } = renderPage();

    await findAmountField();
    await user.click(screen.getByRole("button", { name: "Registrar abono" }));

    expect(
      await screen.findByText("Escribe el monto del abono."),
    ).toBeInTheDocument();
    expect(registerPayment).not.toHaveBeenCalled();
  });

  it("sends the payment once, blocks a second click, shows the progress and opens the sale with the new payment", async () => {
    let resolvePayment: (output: RegisterPaymentOutput) => void = () => {};
    registerPayment.mockReturnValue(
      new Promise((resolve) => {
        resolvePayment = resolve;
      }),
    );
    const { user } = renderPage();

    await user.type(await findAmountField(), "20000");
    await user.click(screen.getByRole("radio", { name: "Transferencia" }));
    await user.click(screen.getByRole("button", { name: "Registrar abono" }));

    const pendingButton = await screen.findByRole("button", {
      name: "Registrando…",
    });
    expect(pendingButton).toHaveAttribute("aria-disabled", "true");
    await user.click(pendingButton);

    expect(registerPayment).toHaveBeenCalledTimes(1);
    expect(registerPayment).toHaveBeenCalledWith({
      saleId: "sale-1",
      amount: 20_000,
      method: "TRANSFER",
    }, expect.any(String));

    getSaleById.mockResolvedValue(
      buildSale({
        pendingBalance: 30_000,
        payments: [
          ...buildSaleDetailPayload().payments,
          {
            id: "payment-3",
            saleId: "sale-1",
            cashRegisterId: "cash-9",
            userId: "user-1",
            amount: 20_000,
            method: "TRANSFER",
            createdAt: "2026-12-08T15:00:00.000Z",
          },
        ],
      }),
    );
    resolvePayment(buildRegisteredPayment(20_000));

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Detalle de venta V-000045",
      }),
    ).toBeInTheDocument();
    const paymentHistory = screen.getByRole("table", {
      name: "Historial de pagos de la venta",
    });
    expect(within(paymentHistory).getByText("Transferencia")).toBeInTheDocument();
  });

  it("explains a refusal from the server in plain Spanish, keeps the amount and shows the updated balance", async () => {
    registerPayment.mockRejectedValue(
      buildHttpError(400, "PAYMENT_AMOUNT_EXCEEDS_BALANCE"),
    );
    const { user } = renderPage();

    const amountField = await findAmountField();
    await user.type(amountField, "40000");
    getSaleById.mockResolvedValue(buildSale({ pendingBalance: 30_000 }));
    await user.click(screen.getByRole("button", { name: "Registrar abono" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("No se pudo registrar el abono");
    expect(alert).toHaveTextContent(
      "El monto supera el saldo pendiente actual de la venta",
    );
    expect(amountField).toHaveValue("40.000");
    expect(
      await screen.findByText(
        `Hasta ${money(30_000)}, el saldo pendiente. En pesos enteros.`,
      ),
    ).toBeInTheDocument();
  });

  it("moves the focus to the new state when the register was closed meanwhile (409)", async () => {
    registerPayment.mockRejectedValue(
      buildHttpError(409, "PAYMENT_CASH_REGISTER_NOT_OPEN"),
    );
    const { user } = renderPage();

    await user.type(await findAmountField(), "20000");
    getOpenCashRegister.mockResolvedValue(null);
    await user.click(screen.getByRole("button", { name: "Registrar abono" }));

    const noRegisterHeading = await screen.findByRole("heading", {
      name: "No hay una caja abierta",
    });
    await waitFor(() => expect(document.activeElement).toBe(noRegisterHeading));
  });

  it("moves the focus to the new state when the sale got paid meanwhile (409)", async () => {
    registerPayment.mockRejectedValue(
      buildHttpError(409, "PAYMENT_SALE_ALREADY_PAID"),
    );
    const { user } = renderPage();

    await user.type(await findAmountField(), "20000");
    getSaleById.mockResolvedValue(buildSale({ status: "PAID", pendingBalance: 0 }));
    await user.click(screen.getByRole("button", { name: "Registrar abono" }));

    const paidHeading = await screen.findByRole("heading", {
      name: "Esta venta ya está pagada",
    });
    await waitFor(() => expect(document.activeElement).toBe(paidHeading));
  });

  it("explains that a register must be open and links to open one", async () => {
    getOpenCashRegister.mockResolvedValue(null);

    renderPage();

    expect(
      await screen.findByRole("heading", { name: "No hay una caja abierta" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Abrir caja" })).toHaveAttribute(
      "href",
      "/abrir",
    );
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it.each([
    [{ paymentType: "CASH", status: "PAID", pendingBalance: 0 }, "Esta venta no admite abonos"],
    [{ status: "CANCELLED" }, "Esta venta está anulada"],
    [{ status: "PAID", pendingBalance: 0 }, "Esta venta ya está pagada"],
  ])("does not offer the form when the sale cannot receive payments (%o)", async (overrides, title) => {
    getSaleById.mockResolvedValue(buildSale(overrides));

    renderPage();

    const heading = await screen.findByRole("heading", { name: title });
    expect(document.activeElement).not.toBe(heading);
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver la venta" })).toHaveAttribute(
      "href",
      "/ventas/sale-1",
    );
  });

  it("lets the user retry when the open register cannot be checked", async () => {
    getOpenCashRegister.mockRejectedValueOnce(new Error("offline"));
    const { user } = renderPage();

    expect(
      await screen.findByRole("heading", { name: "No pudimos comprobar la caja" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));

    expect(await findAmountField()).toBeInTheDocument();
  });

  it("has a way back to the sale that is never the main action", async () => {
    renderPage();

    await findAmountField();
    const backLinks = screen.getAllByRole("link", { name: /volver a la venta/i });
    expect(backLinks[0]).toHaveAttribute("href", "/ventas/sale-1");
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

    await user.click(await screen.findByRole("button", { name: "Reintentar" }));

    expect(await findAmountField()).toBeInTheDocument();
  });
});

const NOT_IN_PAYMENTS_MESSAGE =
  "El abono no aparece en los pagos de la venta. Puedes intentarlo de nuevo.";

/** The backend may still commit up to ~15 s after the request arrived. */
const SETTLE_WINDOW_MILLISECONDS = 30_000;

describe("RegisterPaymentPage - uncertain result (timeout after sending)", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  async function submitPaymentThatTimesOut() {
    registerPayment.mockRejectedValueOnce(buildTimeoutError());
    const rendered = renderPage();

    await rendered.user.type(await findAmountField(), "20000");
    await rendered.user.click(screen.getByRole("radio", { name: "Transferencia" }));
    return rendered;
  }

  async function waitPastSettleWindow() {
    await act(() => vi.advanceTimersByTimeAsync(SETTLE_WINDOW_MILLISECONDS));
  }

  it("re-reads the sale and, if the payment is there, treats it as registered without sending it again", async () => {
    const { user } = await submitPaymentThatTimesOut();
    getSaleById.mockResolvedValue(buildSaleWithNewPayment(20_000, "TRANSFER"));
    await user.click(screen.getByRole("button", { name: "Registrar abono" }));

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Detalle de venta V-000045",
      }),
    ).toBeInTheDocument();
    expect(registerPayment).toHaveBeenCalledTimes(1);
  });

  it("keeps checking, locked, until the server could still have saved it", async () => {
    const { user } = await submitPaymentThatTimesOut();
    await user.click(screen.getByRole("button", { name: "Registrar abono" }));

    await waitFor(() => expect(getSaleById).toHaveBeenCalled());
    const lockedButton = await screen.findByRole("button", { name: "Comprobando…" });
    await act(() => vi.advanceTimersByTimeAsync(SETTLE_WINDOW_MILLISECONDS / 2));
    expect(screen.queryByText(NOT_IN_PAYMENTS_MESSAGE)).not.toBeInTheDocument();
    expect(lockedButton).toHaveAttribute("aria-disabled", "true");

    await waitPastSettleWindow();

    expect(await screen.findByText(NOT_IN_PAYMENTS_MESSAGE)).toBeInTheDocument();
  });

  it("treats a payment that shows up late, within that window, as registered", async () => {
    const { user } = await submitPaymentThatTimesOut();
    await user.click(screen.getByRole("button", { name: "Registrar abono" }));
    await screen.findByRole("button", { name: "Comprobando…" });

    getSaleById.mockResolvedValue(buildSaleWithNewPayment(20_000, "TRANSFER"));
    await waitPastSettleWindow();

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Detalle de venta V-000045",
      }),
    ).toBeInTheDocument();
    expect(registerPayment).toHaveBeenCalledTimes(1);
  });

  it("says the payment does not appear, keeps the amount and only sends again when the user clicks", async () => {
    const { user } = await submitPaymentThatTimesOut();
    await user.click(screen.getByRole("button", { name: "Registrar abono" }));
    await screen.findByRole("button", { name: "Comprobando…" });
    await waitPastSettleWindow();

    const alert = await screen.findByRole("alert");
    await waitFor(() => expect(alert).toHaveTextContent(NOT_IN_PAYMENTS_MESSAGE));
    expect(await findAmountField()).toHaveValue("20.000");
    expect(registerPayment).toHaveBeenCalledTimes(1);

    registerPayment.mockResolvedValue(buildRegisteredPayment(20_000));
    await user.click(screen.getByRole("button", { name: "Registrar abono" }));

    await waitFor(() => expect(registerPayment).toHaveBeenCalledTimes(2));
    // The same unresolved attempt, re-sent at once: same key.
    expect(registerPayment.mock.calls[1][1]).toBe(registerPayment.mock.calls[0][1]);
  });

  it("gives a new key to the payment once the user edits it after «does not appear»", async () => {
    const { user } = await submitPaymentThatTimesOut();
    await user.click(screen.getByRole("button", { name: "Registrar abono" }));
    await screen.findByRole("button", { name: "Comprobando…" });
    await waitPastSettleWindow();
    await screen.findByText(NOT_IN_PAYMENTS_MESSAGE);

    await user.click(screen.getByRole("radio", { name: "Efectivo" }));
    await user.click(screen.getByRole("radio", { name: "Transferencia" }));
    registerPayment.mockResolvedValue(buildRegisteredPayment(20_000));
    await user.click(screen.getByRole("button", { name: "Registrar abono" }));

    await waitFor(() => expect(registerPayment).toHaveBeenCalledTimes(2));
    expect(registerPayment.mock.calls[1][1]).not.toBe(registerPayment.mock.calls[0][1]);
  });

  it("forgets the «does not appear» notice as soon as the user edits the payment", async () => {
    const { user } = await submitPaymentThatTimesOut();
    await user.click(screen.getByRole("button", { name: "Registrar abono" }));
    await screen.findByRole("button", { name: "Comprobando…" });
    await waitPastSettleWindow();
    await screen.findByText(NOT_IN_PAYMENTS_MESSAGE);

    await user.type(await findAmountField(), "0");

    await waitFor(() =>
      expect(screen.queryByText(NOT_IN_PAYMENTS_MESSAGE)).not.toBeInTheDocument(),
    );
  });

  it("does not treat an older payment or a different amount as this one", async () => {
    const { user } = await submitPaymentThatTimesOut();
    getSaleById.mockResolvedValue(buildSaleWithNewPayment(15_000, "TRANSFER"));
    await user.click(screen.getByRole("button", { name: "Registrar abono" }));
    await screen.findByRole("button", { name: "Comprobando…" });
    await waitPastSettleWindow();

    expect(await screen.findByText(NOT_IN_PAYMENTS_MESSAGE)).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { level: 1, name: "Detalle de venta V-000045" }),
    ).not.toBeInTheDocument();
  });

  it("does not take a look-alike payment registered by another user as this one", async () => {
    const { user } = await submitPaymentThatTimesOut();
    getSaleById.mockResolvedValue(
      buildSaleWithNewPayment(20_000, "TRANSFER", { userId: "user-2" }),
    );
    await user.click(screen.getByRole("button", { name: "Registrar abono" }));
    await screen.findByRole("button", { name: "Comprobando…" });
    await waitPastSettleWindow();

    expect(await screen.findByText(NOT_IN_PAYMENTS_MESSAGE)).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { level: 1, name: "Detalle de venta V-000045" }),
    ).not.toBeInTheDocument();
  });

  it("counts it as registered even if it went into another register (the one open when it arrived)", async () => {
    const { user } = await submitPaymentThatTimesOut();
    getSaleById.mockResolvedValue(
      buildSaleWithNewPayment(20_000, "TRANSFER", { cashRegisterId: "cash-10" }),
    );
    await user.click(screen.getByRole("button", { name: "Registrar abono" }));

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Detalle de venta V-000045",
      }),
    ).toBeInTheDocument();
    expect(registerPayment).toHaveBeenCalledTimes(1);
  });

  it("stays locked while the sale cannot be re-read, and lets the user check again", async () => {
    const { user } = await submitPaymentThatTimesOut();
    getSaleById.mockRejectedValue(new AxiosError("Network Error", "ERR_NETWORK"));
    await user.click(screen.getByRole("button", { name: "Registrar abono" }));

    expect(
      await screen.findByText(
        "No pudimos comprobar si el abono se registró. Revisa tu conexión y comprueba de nuevo antes de volver a intentarlo.",
      ),
    ).toBeInTheDocument();
    const lockedButton = screen.getByRole("button", { name: "Comprobando…" });
    expect(lockedButton).toHaveAttribute("aria-disabled", "true");
    await user.click(lockedButton);
    expect(registerPayment).toHaveBeenCalledTimes(1);

    getSaleById.mockResolvedValue(pendingSale);
    await user.click(screen.getByRole("button", { name: "Comprobar de nuevo" }));
    await waitPastSettleWindow();

    expect(await screen.findByText(NOT_IN_PAYMENTS_MESSAGE)).toBeInTheDocument();
    expect(registerPayment).toHaveBeenCalledTimes(1);
  });
});
