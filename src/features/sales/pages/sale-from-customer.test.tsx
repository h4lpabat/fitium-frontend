import { act, screen, waitFor, within } from "@testing-library/react";
import { Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useAuthStore } from "@/features/auth";
import { queryKeys } from "@/shared/api/query-keys";
import { renderWithProviders } from "@/shared/test/render";

import { parseCreatedSaleResponse } from "../api/create-sale-response";
import { getSaleAttemptStore, simulateSaleAttemptPageReload } from "../hooks/sale-attempt-store";
import { resetSaleDraft, useSaleDraftStore } from "../store/sale-draft-store";
import { CUSTOMER_ID, OPEN_REGISTER_ID, buildCreatedSalePayload } from "../test/create-sale-fixtures";
import { WATER_PRODUCT_ID, buildCartLine, buildProductEntry } from "../test/sale-cart-fixtures";
import { catalogPlans, catalogProducts, openRegister } from "../test/sale-page-mocks";
import { ChargeSalePage } from "./charge-sale-page";
import { NewSalePage } from "./new-sale-page";

const mocks = vi.hoisted(() => ({
  getOpenCashRegister: vi.fn(),
  getProducts: vi.fn(),
  getMembershipPlans: vi.fn(),
  getCustomers: vi.fn(),
  getCustomerById: vi.fn(),
  createSale: vi.fn(),
  getAllSales: vi.fn(),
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
  getCustomerById: mocks.getCustomerById,
}));
vi.mock("@/features/sales/api/create-sale.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/sales/api/create-sale.api")>()),
  createSale: mocks.createSale,
}));
vi.mock("@/features/sales/api/sale.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/sales/api/sale.api")>()),
  getAllSales: mocks.getAllSales,
}));

const lucia = { id: CUSTOMER_ID, firstName: "Lucía", lastName: "Gómez", email: null, phone: "3001234567", status: true };
const pedro = { ...lucia, id: "7c1f8a52-6a4c-4bd2-9a57-9f5b0f6f0b11", firstName: "Pedro", lastName: "Ruiz" };

function LocationProbe() {
  const { pathname, search } = useLocation();
  return <p data-testid="location">{pathname + search}</p>;
}

function renderSale(route: string) {
  return renderWithProviders(
    <>
      <LocationProbe />
      <Routes>
        <Route path="/ventas" element={<h1>Listado de ventas</h1>} />
        <Route path="/ventas/nueva" element={<NewSalePage />} />
        <Route path="/ventas/nueva/cobrar" element={<ChargeSalePage />} />
        <Route path="/ventas/:id/confirmacion" element={<h1>Confirmación</h1>} />
        <Route path="/clientes/:id" element={<h1>Ficha del cliente</h1>} />
      </Routes>
    </>,
    { route },
  );
}

const newSaleRoute = `/ventas/nueva?cliente=${CUSTOMER_ID}`;
const chargeRoute = `/ventas/nueva/cobrar?cliente=${CUSTOMER_ID}`;

beforeEach(() => {
  vi.clearAllMocks();
  resetSaleDraft();
  sessionStorage.clear();
  simulateSaleAttemptPageReload();
  useAuthStore.setState({ user: { id: "user-1", name: "Caja" } });
  mocks.getOpenCashRegister.mockResolvedValue(openRegister);
  mocks.getProducts.mockResolvedValue(catalogProducts);
  mocks.getMembershipPlans.mockResolvedValue(catalogPlans);
  mocks.getCustomers.mockResolvedValue([lucia, pedro]);
  mocks.getCustomerById.mockImplementation(async (customerId: string) => (customerId === pedro.id ? pedro : lucia));
  mocks.getAllSales.mockResolvedValue([]);
  mocks.createSale.mockResolvedValue(parseCreatedSaleResponse(buildCreatedSalePayload({ customerId: CUSTOMER_ID, total: 3_000 })));
});

describe("sale started from a customer", () => {
  it("says who it is for and registers it to that customer without searching", async () => {
    const { user } = renderSale(newSaleRoute);

    const customerCard = await screen.findByRole("region", { name: "Cliente de la venta" });
    expect(await within(customerCard).findByText("Lucía Gómez")).toBeInTheDocument();

    await user.click(await screen.findByRole("button", { name: "Agregar Agua" }));
    await user.click(screen.getByRole("button", { name: "Cobrar" }));
    expect(await screen.findByText("Cliente seleccionado")).toBeInTheDocument();
    expect(screen.getByText("Lucía Gómez")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Confirmar venta" }));
    await waitFor(() => expect(mocks.createSale).toHaveBeenCalledTimes(1));
    expect(mocks.createSale.mock.calls[0][0].body.customerId).toBe(CUSTOMER_ID);
  });

  it("goes on without the customer once removed", async () => {
    const { user } = renderSale(newSaleRoute);

    await user.click(await screen.findByRole("button", { name: "Quitar a Lucía Gómez de la venta" }));

    expect(screen.queryByRole("region", { name: "Cliente de la venta" })).not.toBeInTheDocument();
    expect(screen.getByTestId("location")).toHaveTextContent(/^\/ventas\/nueva$/);
  });

  it("returns to the customer when the sale is cancelled", async () => {
    const { user } = renderSale(newSaleRoute);
    expect(await screen.findByRole("link", { name: "Volver al cliente" })).toHaveAttribute("href", `/clientes/${CUSTOMER_ID}`);

    await user.click(await screen.findByRole("button", { name: "Agregar Agua" }));
    await user.click(screen.getByRole("button", { name: "Cancelar venta" }));

    expect(await screen.findByRole("heading", { name: "Ficha del cliente" })).toBeInTheDocument();
    expect(useSaleDraftStore.getState().lines).toEqual([]);
  });

  it("warns about an inactive customer and lets the sale go on without them", async () => {
    mocks.getCustomerById.mockResolvedValue({ ...lucia, status: false });
    const { user } = renderSale(newSaleRoute);

    expect(await screen.findByText("Lucía Gómez está en estado inactivo")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Seguir sin este cliente" }));

    expect(screen.queryByText("Lucía Gómez está en estado inactivo")).not.toBeInTheDocument();
  });
});

describe("charging a sale started from a customer", () => {
  beforeEach(() => {
    useSaleDraftStore.getState().replaceLines([buildCartLine(buildProductEntry({ price: 3_000, stock: 10 }))]);
  });

  it("keeps the customer changed on the charge screen when going back to the cart", async () => {
    const { user } = renderSale(chargeRoute);

    await user.click(await screen.findByRole("button", { name: "Quitar" }));
    await user.click(await screen.findByRole("button", { name: "Seleccionar a Pedro Ruiz" }));
    await user.click(screen.getByRole("link", { name: "Volver al carrito" }));

    const customerCard = await screen.findByRole("region", { name: "Cliente de la venta" });
    expect(await within(customerCard).findByText("Pedro Ruiz")).toBeInTheDocument();
    expect(screen.queryByText("Lucía Gómez")).not.toBeInTheDocument();
  });

  it("keeps the payment choices when the customer changes", async () => {
    const { user } = renderSale(chargeRoute);

    await user.click(await screen.findByRole("radio", { name: "Transferencia" }));
    await user.click(screen.getByRole("button", { name: "Quitar" }));
    await user.click(await screen.findByRole("button", { name: "Seleccionar a Pedro Ruiz" }));

    expect(screen.getByRole("radio", { name: "Transferencia" })).toBeChecked();
  });

  it("keeps the customer changed on the charge screen in the address, for a reload or going back", async () => {
    const { user } = renderSale(chargeRoute);

    await user.click(await screen.findByRole("button", { name: "Quitar" }));
    expect(screen.getByTestId("location")).toHaveTextContent(/^\/ventas\/nueva\/cobrar$/);

    await user.click(await screen.findByRole("button", { name: "Seleccionar a Pedro Ruiz" }));
    expect(screen.getByTestId("location")).toHaveTextContent(`/ventas/nueva/cobrar?cliente=${pedro.id}`);
  });

  it("keeps what was filled in, without charging, when the customer turns inactive meanwhile", async () => {
    const { user, queryClient } = renderSale(chargeRoute);
    await user.click(await screen.findByRole("radio", { name: "Transferencia" }));

    act(() => {
      queryClient.setQueryData(queryKeys.customers.byId(CUSTOMER_ID), { ...lucia, status: false });
    });

    expect(await screen.findByText("Lucía Gómez está en estado inactivo")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Transferencia" })).toBeChecked();
    expect(screen.getByRole("button", { name: "Confirmar venta" })).toBeDisabled();

    await user.click(await screen.findByRole("button", { name: "Seleccionar a Pedro Ruiz" }));
    expect(screen.queryByText("Lucía Gómez está en estado inactivo")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Confirmar venta" }));
    await waitFor(() => expect(mocks.createSale).toHaveBeenCalledTimes(1));
    expect(mocks.createSale.mock.calls[0][0].body.customerId).toBe(pedro.id);
  });

  it("recovers the customer that failed to load while an earlier sale was being checked", async () => {
    mocks.getCustomerById.mockRejectedValueOnce(new Error("Servidor caído"));
    getSaleAttemptStore().setRecord({
      status: "not-registered",
      attempt: {
        idempotencyKey: "attempt-key-1",
        request: {
          paymentType: "CASH",
          body: {
            cashRegisterId: OPEN_REGISTER_ID,
            customerId: CUSTOMER_ID,
            items: [{ productId: WATER_PRODUCT_ID, quantity: 1 }],
            paymentMethod: "CASH",
          },
        },
        knownSaleIds: [],
        userId: "user-1",
        sentAtMilliseconds: 0,
        calendarDay: "2026-12-09",
      },
    });
    const { user, queryClient } = renderSale(chargeRoute);
    expect(await screen.findByText("No pudimos cargar el cliente de la venta")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Confirmar venta" })).toBeDisabled();

    await act(() => queryClient.refetchQueries({ queryKey: queryKeys.customers.byId(CUSTOMER_ID) }));
    expect(await screen.findByText("Cliente seleccionado")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Confirmar venta" }));

    await waitFor(() => expect(mocks.createSale).toHaveBeenCalledTimes(1));
    expect(mocks.createSale.mock.calls[0][0].body.customerId).toBe(CUSTOMER_ID);
    expect(mocks.createSale.mock.calls[0][1]).toBe("attempt-key-1");
  });

  it("never charges without the customer silently when they cannot be loaded", async () => {
    mocks.getCustomerById.mockRejectedValueOnce(new Error("Servidor caído"));
    const { user } = renderSale(chargeRoute);

    expect(await screen.findByText("No pudimos cargar el cliente de la venta")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Confirmar venta" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("Cliente seleccionado")).toBeInTheDocument();
  });
});
