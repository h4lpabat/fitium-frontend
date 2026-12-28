import { screen, waitFor, within } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import { Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useAuthStore } from "@/features/auth";
import { queryKeys } from "@/shared/api/query-keys";
import { createTestQueryClient, renderWithProviders } from "@/shared/test/render";
import { formatCurrency } from "@/shared/utils/format";

import { InvalidCreatedSaleResponseError, parseCreatedSaleResponse } from "../api/create-sale-response";
import { getSaleAttemptStore, simulateSaleAttemptPageReload } from "../hooks/sale-attempt-store";
import { resetSaleDraft, useSaleDraftStore } from "../store/sale-draft-store";
import { CREATED_SALE_ID, CUSTOMER_ID, OPEN_REGISTER_ID, buildCreatedSalePayload } from "../test/create-sale-fixtures";
import {
  MONTHLY_PLAN_ID,
  WATER_PRODUCT_ID,
  buildCartLine,
  buildPlanEntry,
  buildPlanRow,
  buildProductEntry,
  buildProductRow,
} from "../test/sale-cart-fixtures";
import { ChargeSalePage } from "./charge-sale-page";

const mocks = vi.hoisted(() => ({
  getOpenCashRegister: vi.fn(),
  getProducts: vi.fn(),
  getMembershipPlans: vi.fn(),
  getCustomers: vi.fn(),
  createCustomer: vi.fn(),
  createSale: vi.fn(),
  getAllSales: vi.fn(),
  getSaleById: vi.fn(),
}));

vi.mock("@/features/cash-register/api/cash-register.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/cash-register/api/cash-register.api")>()),
  getOpenCashRegister: mocks.getOpenCashRegister,
}));
vi.mock("@/features/products/api/product.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/products/api/product.api")>()),
  getProducts: mocks.getProducts,
}));
vi.mock("@/features/membership-plans/api/membership-plan.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/membership-plans/api/membership-plan.api")>()),
  getMembershipPlans: mocks.getMembershipPlans,
}));
vi.mock("@/features/customers/api/customer.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/customers/api/customer.api")>()),
  getCustomers: mocks.getCustomers,
  createCustomer: mocks.createCustomer,
}));
vi.mock("@/features/sales/api/create-sale.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/sales/api/create-sale.api")>()),
  createSale: mocks.createSale,
}));
vi.mock("@/features/sales/api/sale.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/sales/api/sale.api")>()),
  getAllSales: mocks.getAllSales,
  getSaleById: mocks.getSaleById,
}));
vi.mock("sonner", async (importOriginal) => ({
  ...(await importOriginal<typeof import("sonner")>()),
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}));

const openRegister = { id: OPEN_REGISTER_ID, registerNumber: 12, initialAmount: 100_000, openedAt: "2026-12-09T13:00:00.000Z" };
const lucia = { id: CUSTOMER_ID, firstName: "Lucía", lastName: "Gómez", email: null, phone: "3001234567", status: true };
const water = buildProductEntry({ price: 3_000, stock: 10 });
const monthlyPlan = buildPlanEntry({ price: 80_000 });

function money(amount: number) {
  return formatCurrency(amount).replace(/\s/g, " ");
}

function ConfirmationProbe() {
  const location = useLocation();
  return <h1>Confirmación {JSON.stringify(location.state)}</h1>;
}

function renderCharge(queryClient = createTestQueryClient()) {
  return renderWithProviders(
    <Routes>
      <Route path="/ventas/nueva/cobrar" element={<ChargeSalePage />} />
      <Route path="/ventas/nueva" element={<h1>Nueva venta</h1>} />
      <Route path="/ventas/:id/confirmacion" element={<ConfirmationProbe />} />
      <Route path="/ventas/:id" element={<h1>Detalle de venta</h1>} />
    </Routes>,
    { route: "/ventas/nueva/cobrar", queryClient },
  );
}

function getSummary() {
  return screen.getByRole("region", { name: "Resumen de la venta" });
}

async function findConfirmButton() {
  return screen.findByRole("button", { name: "Confirmar venta" });
}

function buildTimeoutError() {
  return new AxiosError("timeout", "ECONNABORTED", { method: "post", url: "/sales/cash", headers: new AxiosHeaders() });
}

beforeEach(() => {
  vi.clearAllMocks();
  resetSaleDraft();
  sessionStorage.clear();
  simulateSaleAttemptPageReload();
  useAuthStore.setState({ user: { id: "user-1", name: "Caja" } });
  useSaleDraftStore.getState().replaceLines([buildCartLine(water, 2)]);
  mocks.getOpenCashRegister.mockResolvedValue(openRegister);
  mocks.getProducts.mockResolvedValue([buildProductRow({ price: 3_000, stock: 10 })]);
  mocks.getMembershipPlans.mockResolvedValue([buildPlanRow({ price: 80_000 })]);
  mocks.getCustomers.mockResolvedValue([lucia]);
  mocks.getAllSales.mockResolvedValue([]);
  mocks.createSale.mockResolvedValue(parseCreatedSaleResponse(buildCreatedSalePayload({ customerId: null, total: 6_000 })));
});

describe("ChargeSalePage: current prices (I-3)", () => {
  it("re-reads the catalog and never charges the cached prices", async () => {
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(queryKeys.products.all, [buildProductRow({ price: 3_000 })]);
    mocks.getProducts.mockResolvedValue([buildProductRow({ price: 3_500, stock: 10 })]);
    renderCharge(queryClient);

    expect(await screen.findByRole("status", { name: "Comprobando precios actuales" })).toBeInTheDocument();
    await findConfirmButton();
    expect(mocks.getProducts).toHaveBeenCalled();
    expect(within(getSummary()).getAllByText(money(7_000)).length).toBeGreaterThan(0);
    expect(within(getSummary()).queryByText(money(6_000))).not.toBeInTheDocument();
    expect(within(getSummary()).getByText("Con los precios actuales.")).toBeInTheDocument();
  });

  it("lists every change and blocks charging until the cart is updated", async () => {
    mocks.getProducts.mockResolvedValue([buildProductRow({ price: 3_500, stock: 1 })]);
    const { user } = renderCharge();

    const changesAlert = await screen.findByRole("alert", { name: /cambiaron/i });
    expect(within(changesAlert).getByText(`Agua: el precio cambió de ${money(3_000)} a ${money(3_500)}.`)).toBeInTheDocument();
    expect(within(changesAlert).getByText("Agua: solo queda 1 unidad (tenías 2 en el carrito).")).toBeInTheDocument();
    expect(await findConfirmButton()).toBeDisabled();

    await user.click(within(changesAlert).getByRole("button", { name: "Actualizar el carrito" }));

    expect(screen.queryByRole("alert", { name: /cambiaron/i })).not.toBeInTheDocument();
    expect(useSaleDraftStore.getState().lines).toEqual([
      buildCartLine({ ...water, price: 3_500, stock: 1, detail: "1 unidad disponible" }, 1),
    ]);
    expect(await findConfirmButton()).toBeEnabled();
  });

  it("shows an error with retry when the current prices cannot be read", async () => {
    mocks.getProducts.mockRejectedValueOnce(new Error("Servidor caído"));
    const { user } = renderCharge();

    expect(await screen.findByRole("heading", { name: "No pudimos comprobar los precios actuales" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await findConfirmButton()).toBeEnabled();
  });
});

describe("ChargeSalePage: charging", () => {
  it("offers only cash and transfer as payment methods, cash by default", async () => {
    renderCharge();
    await findConfirmButton();

    const methods = screen.getByRole("radiogroup", { name: "Medio de pago" });
    const methodNames = within(methods).getAllByRole("radio").map((radio) => radio.getAttribute("value"));
    expect(methodNames).toEqual(["CASH", "TRANSFER"]);
    expect(within(methods).getByRole("radio", { name: "Efectivo" })).toBeChecked();
    expect(within(methods).getByRole("radio", { name: "Transferencia" })).not.toBeChecked();
    expect(within(methods).queryByRole("radio", { name: "Tarjeta" })).not.toBeInTheDocument();
  });

  it("registers a cash sale with ids and quantities only, then opens its confirmation", async () => {
    const { user } = renderCharge();

    await user.click(await findConfirmButton());

    expect(await screen.findByRole("heading", { name: /Confirmación/ })).toHaveTextContent(CREATED_SALE_ID);
    expect(mocks.createSale).toHaveBeenCalledTimes(1);
    expect(mocks.createSale).toHaveBeenCalledWith({
      paymentType: "CASH",
      body: { cashRegisterId: OPEN_REGISTER_ID, items: [{ productId: WATER_PRODUCT_ID, quantity: 2 }], paymentMethod: "CASH" },
    }, expect.any(String));
    expect(screen.getByRole("heading", { name: /Confirmación/ })).toHaveTextContent('"expectedTotal":6000');
    expect(useSaleDraftStore.getState().lines).toEqual([]);
  });

  it("requires a customer for a plan and sells it with the chosen customer and method", async () => {
    useSaleDraftStore.getState().replaceLines([buildCartLine(monthlyPlan)]);
    const { user } = renderCharge();

    await user.click(await findConfirmButton());
    expect(await screen.findByText("Selecciona un cliente: la venta incluye un plan y la membresía es para él.")).toBeInTheDocument();
    expect(mocks.createSale).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getByRole("searchbox", { name: "Buscar cliente" })).toHaveFocus());

    await user.click(await screen.findByRole("button", { name: "Seleccionar a Lucía Gómez" }));
    await user.click(screen.getByRole("radio", { name: "Transferencia" }));
    await user.click(screen.getByRole("button", { name: "Confirmar venta" }));

    await waitFor(() =>
      expect(mocks.createSale).toHaveBeenCalledWith({
        paymentType: "CASH",
        body: { cashRegisterId: OPEN_REGISTER_ID, customerId: CUSTOMER_ID, items: [{ planId: MONTHLY_PLAN_ID, quantity: 1 }], paymentMethod: "TRANSFER" },
      }, expect.any(String)),
    );
  });

  it("registers an installments sale with the initial payment below the current total", async () => {
    const { user } = renderCharge();
    await findConfirmButton();

    await user.click(screen.getByRole("radio", { name: /Abonos/ }));
    await user.click(await screen.findByRole("button", { name: "Seleccionar a Lucía Gómez" }));
    await user.type(screen.getByLabelText("¿Cuánto paga hoy?"), "6000");
    await user.tab();
    expect(await screen.findByText(`El abono debe ser menor que el total (${money(6_000)}). Si paga todo, elige Contado.`)).toBeInTheDocument();

    await user.clear(screen.getByLabelText("¿Cuánto paga hoy?"));
    await user.type(screen.getByLabelText("¿Cuánto paga hoy?"), "2000");
    expect(within(getSummary()).getByText(money(4_000))).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Confirmar venta" }));

    await waitFor(() =>
      expect(mocks.createSale).toHaveBeenCalledWith({
        paymentType: "INSTALLMENTS",
        body: {
          cashRegisterId: OPEN_REGISTER_ID,
          customerId: CUSTOMER_ID,
          items: [{ productId: WATER_PRODUCT_ID, quantity: 2 }],
          initialPayment: { amount: 2_000, method: "CASH" },
        },
      }, expect.any(String)),
    );
  });

  it("creates a customer from the charge screen and selects it without submitting the sale", async () => {
    const newCustomer = { ...lucia, id: "c7a1c2a4-5b6d-4e8f-9a0b-1c2d3e4f5a99", firstName: "Ana", lastName: "Ruiz" };
    mocks.createCustomer.mockResolvedValue(newCustomer);
    const { user } = renderCharge();
    await findConfirmButton();

    await user.click(screen.getByRole("button", { name: "Nuevo cliente" }));
    await user.type(screen.getByLabelText("Nombre"), "Ana");
    await user.type(screen.getByLabelText("Apellido"), "Ruiz");
    await user.click(screen.getByRole("button", { name: "Guardar cliente" }));

    expect(await screen.findByText("Ana Ruiz")).toBeInTheDocument();
    expect(mocks.createSale).not.toHaveBeenCalled();
  });

  it("shows the server refusal and keeps the cart", async () => {
    mocks.createSale.mockRejectedValue(
      new AxiosError("Conflict", "ERR_BAD_REQUEST", undefined, null, {
        status: 409, statusText: "", headers: {}, config: { headers: new AxiosHeaders() },
        data: { success: false, statusCode: 409, code: "SALE_CASH_REGISTER_NOT_OPEN", message: "technical" },
      }),
    );
    const { user } = renderCharge();

    await user.click(await findConfirmButton());

    expect(await screen.findByText(/No hay una caja abierta \(puede que la hayan cerrado\)/)).toBeInTheDocument();
    expect(useSaleDraftStore.getState().lines).toHaveLength(1);
  });

  it("asks to go back when the cart is empty", async () => {
    resetSaleDraft();
    renderCharge();

    expect(await screen.findByRole("heading", { name: "No hay productos por cobrar" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Volver a la venta" })).toHaveAttribute("href", "/ventas/nueva");
  });
});

/** A sale left `sending` by the page before a reload (F5 on «Registrando…»). */
function storeAttemptSentBeforeReload() {
  getSaleAttemptStore().setRecord({
    status: "sending",
    attempt: {
      idempotencyKey: "attempt-key-1",
      request: {
        paymentType: "CASH",
        body: {
          cashRegisterId: OPEN_REGISTER_ID,
          items: [{ productId: WATER_PRODUCT_ID, quantity: 2 }],
          paymentMethod: "CASH",
        },
      },
      knownSaleIds: [],
      userId: "user-1",
      sentAtMilliseconds: Date.now() - 60_000,
      calendarDay: "2026-12-09",
      draftId: useSaleDraftStore.getState().draftId,
    },
  });
  simulateSaleAttemptPageReload();
}

/** A sale with Lucía proved missing (e.g. after a reload and its check). */
function storeNotRegisteredSaleForLucia() {
  getSaleAttemptStore().setRecord({
    status: "not-registered",
    attempt: {
      idempotencyKey: "attempt-key-1",
      request: {
        paymentType: "CASH",
        body: {
          cashRegisterId: OPEN_REGISTER_ID,
          customerId: CUSTOMER_ID,
          items: [{ productId: WATER_PRODUCT_ID, quantity: 2 }],
          paymentMethod: "CASH",
        },
      },
      knownSaleIds: [],
      userId: "user-1",
      sentAtMilliseconds: 0,
      calendarDay: "2026-12-09",
    },
  });
}

describe("ChargeSalePage: key of a sale proved missing (M-9, M-10)", () => {
  it("re-sending the same sale keeps its key even after picking the customer again", async () => {
    storeNotRegisteredSaleForLucia();
    const { user } = renderCharge();
    expect(await screen.findByText("La venta no se registró")).toBeInTheDocument();

    await user.click(await screen.findByRole("button", { name: "Seleccionar a Lucía Gómez" }));
    expect(screen.queryByText("La venta no se registró")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Confirmar venta" }));

    await waitFor(() => expect(mocks.createSale).toHaveBeenCalledTimes(1));
    expect(mocks.createSale.mock.calls[0][1]).toBe("attempt-key-1");
  });

  it("forgets the missing sale when the cashier leaves the charge screen", async () => {
    storeNotRegisteredSaleForLucia();
    const { unmount } = renderCharge();
    await screen.findByText("La venta no se registró");

    unmount();

    expect(getSaleAttemptStore().getRecord()).toBeUndefined();
  });
});

describe("ChargeSalePage: failed refresh of the prices (M-7)", () => {
  it("keeps the form as filled in, blocks charging and offers a retry", async () => {
    const queryClient = createTestQueryClient();
    const { user } = renderCharge(queryClient);
    await findConfirmButton();
    await user.click(screen.getByRole("radio", { name: "Transferencia" }));

    mocks.getProducts.mockRejectedValueOnce(new Error("offline"));
    await queryClient.refetchQueries({ queryKey: queryKeys.products.all });

    expect(await screen.findByText("No pudimos actualizar los precios actuales")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Transferencia" })).toBeChecked();
    expect(screen.getByRole("button", { name: "Confirmar venta" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Reintentar" }));

    await waitFor(() =>
      expect(screen.queryByText("No pudimos actualizar los precios actuales")).not.toBeInTheDocument(),
    );
    expect(screen.getByRole("radio", { name: "Transferencia" })).toBeChecked();
    expect(screen.getByRole("button", { name: "Confirmar venta" })).toBeEnabled();
  });
});

describe("ChargeSalePage: reload while sending (I-1)", () => {
  it("stays locked, checks again and opens the sale it finds, emptying the cart", async () => {
    storeAttemptSentBeforeReload();
    let resolveSales: (sales: unknown) => void = () => undefined;
    mocks.getAllSales.mockReturnValue(new Promise((resolve) => { resolveSales = resolve; }));
    mocks.getSaleById.mockResolvedValue({
      id: "found-sale",
      items: [{ productId: WATER_PRODUCT_ID, planId: null, quantity: 2 }],
      payments: [{ amount: 6_000, method: "CASH" }],
    });
    renderCharge(createTestQueryClient());

    expect(await screen.findByText("Comprobando si la venta se registró")).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: /Confirmar venta|Comprobando/ })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    resolveSales([{ id: "found-sale", userId: "user-1", customerId: null }]);

    expect(await screen.findByRole("heading", { name: "Detalle de venta" })).toBeInTheDocument();
    expect(useSaleDraftStore.getState().lines).toEqual([]);
    expect(mocks.createSale).not.toHaveBeenCalled();
  });

  it("unlocks charging, keeping the cart, once the check proves it was not saved", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    storeAttemptSentBeforeReload();
    renderCharge(createTestQueryClient());

    // The reload is the failure: the sale may still show up for 30 s.
    expect(await screen.findByText("Comprobando si la venta se registró")).toBeInTheDocument();
    await vi.advanceTimersByTimeAsync(30_000);
    vi.useRealTimers();
    expect(await screen.findByText("La venta no se registró")).toBeInTheDocument();
    expect(await findConfirmButton()).not.toHaveAttribute("aria-disabled");
    expect(useSaleDraftStore.getState().lines).toHaveLength(1);
  });
});

describe("ChargeSalePage: no duplicate sale", () => {
  it("locks charging after a timeout and opens the sale once the check finds it", async () => {
    mocks.createSale.mockRejectedValue(buildTimeoutError());
    mocks.getAllSales.mockResolvedValueOnce([]).mockResolvedValue([
      { id: "found-sale", userId: "user-1", customerId: null },
    ]);
    mocks.getSaleById.mockResolvedValue({
      id: "found-sale",
      items: [{ productId: WATER_PRODUCT_ID, planId: null, quantity: 2 }],
      payments: [{ amount: 6_000, method: "CASH" }],
    });
    const { user } = renderCharge();

    await user.click(await findConfirmButton());

    expect(await screen.findByRole("heading", { name: "Detalle de venta" })).toBeInTheDocument();
    expect(mocks.createSale).toHaveBeenCalledTimes(1);
  });

  it("keeps the lock after leaving and coming back while the outcome is unknown", async () => {
    const queryClient = createTestQueryClient();
    getSaleAttemptStore().setRecord({
      status: "check-failed",
      attempt: {
        request: { paymentType: "CASH", body: { cashRegisterId: OPEN_REGISTER_ID, items: [], paymentMethod: "CASH" } },
        idempotencyKey: "attempt-key-1",
        knownSaleIds: [], userId: "user-1", sentAtMilliseconds: 0, calendarDay: "2026-12-09",
      },
    });
    renderCharge(queryClient);

    expect(await screen.findByText(/No pudimos comprobar si la venta se registró/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Comprobar de nuevo/ })).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: /Confirmar venta|Comprobando/ })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("treats a malformed success answer as registered and opens the sale: never re-sent", async () => {
    mocks.createSale.mockRejectedValue(new InvalidCreatedSaleResponseError(CREATED_SALE_ID, null));
    const { user } = renderCharge();

    await user.click(await findConfirmButton());

    expect(await screen.findByRole("heading", { name: "Detalle de venta" })).toBeInTheDocument();
    expect(mocks.createSale).toHaveBeenCalledTimes(1);
    expect(useSaleDraftStore.getState().lines).toEqual([]);
  });

  it("after a success answer it could not read, never offers to charge again", async () => {
    mocks.createSale.mockRejectedValue(new InvalidCreatedSaleResponseError(null, null));
    mocks.getAllSales.mockResolvedValue([]);
    const { user } = renderCharge();

    await user.click(await findConfirmButton());

    expect(await screen.findByRole("heading", { name: "Nueva venta" }, { timeout: 4_000 })).toBeInTheDocument();
    expect(getSaleAttemptStore().getRecord()?.status).toBe("registered-unconfirmed");
    expect(mocks.createSale).toHaveBeenCalledTimes(1);
  });

  it("opens the sale when the server answers with one it already had: never charged again", async () => {
    mocks.getAllSales.mockResolvedValue([{ id: CREATED_SALE_ID, userId: "user-1", customerId: null }]);
    const { user } = renderCharge();

    await user.click(await findConfirmButton());

    expect(await screen.findByRole("heading", { name: "Detalle de venta" })).toBeInTheDocument();
    expect(mocks.createSale).toHaveBeenCalledTimes(1);
    expect(useSaleDraftStore.getState().lines).toEqual([]);
  });

  it("sends once on a double click", async () => {
    let resolveSale: (value: unknown) => void = () => undefined;
    mocks.createSale.mockReturnValue(new Promise((resolve) => { resolveSale = resolve; }));
    const { user } = renderCharge();
    const confirmButton = await findConfirmButton();

    await user.dblClick(confirmButton);
    await waitFor(() => expect(mocks.createSale).toHaveBeenCalledTimes(1));
    resolveSale(parseCreatedSaleResponse(buildCreatedSalePayload({ customerId: null })));
    expect(await screen.findByRole("heading", { name: /Confirmación/ })).toBeInTheDocument();
    expect(mocks.createSale).toHaveBeenCalledTimes(1);
  });
});
