import { act, screen, within } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createTestQueryClient, renderWithProviders } from "@/shared/test/render";
import { formatCurrency } from "@/shared/utils/format";

import { getSaleAttemptStore } from "../hooks/sale-attempt-store";
import { resetSaleDraft, useSaleDraftStore } from "../store/sale-draft-store";
import { OPEN_REGISTER_ID } from "../test/create-sale-fixtures";
import { catalogPlans, catalogProducts, openRegister } from "../test/sale-page-mocks";
import { NewSalePage } from "./new-sale-page";

const { getOpenCashRegister, getProducts, getMembershipPlans } = vi.hoisted(() => ({
  getOpenCashRegister: vi.fn(),
  getProducts: vi.fn(),
  getMembershipPlans: vi.fn(),
}));

vi.mock("@/features/cash-register/api/cash-register.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/cash-register/api/cash-register.api")>()),
  getOpenCashRegister,
}));

vi.mock("@/features/products/api/product.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/products/api/product.api")>()),
  getProducts,
}));

vi.mock("@/features/membership-plans/api/membership-plan.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/membership-plans/api/membership-plan.api")>()),
  getMembershipPlans,
}));

function money(amount: number) {
  return formatCurrency(amount).replace(/\s/g, " ");
}

function renderNewSale(queryClient = createTestQueryClient()) {
  return renderWithProviders(
    <Routes>
      <Route path="/ventas" element={<h1>Listado de ventas</h1>} />
      <Route path="/ventas/nueva" element={<NewSalePage />} />
      <Route path="/ventas/nueva/cobrar" element={<h1>Cobrar venta</h1>} />
      <Route path="/ventas/:id" element={<h1>Detalle de venta</h1>} />
      <Route path="/abrir" element={<h1>Abrir caja</h1>} />
    </Routes>,
    { route: "/ventas/nueva", queryClient },
  );
}

async function findCatalog() {
  return screen.findByRole("list", { name: "Productos y planes disponibles" });
}

function getCart() {
  return screen.getByRole("region", { name: "Carrito" });
}

beforeEach(() => {
  vi.clearAllMocks();
  resetSaleDraft();
  sessionStorage.clear();
  getOpenCashRegister.mockResolvedValue(openRegister);
  getProducts.mockResolvedValue(catalogProducts);
  getMembershipPlans.mockResolvedValue(catalogPlans);
});

describe("NewSalePage", () => {
  it("offers only active products and active plans of the open register's catalog", async () => {
    renderNewSale();

    const catalog = await findCatalog();
    expect(screen.getByRole("region", { name: "Estado de la caja" })).toBeInTheDocument();
    expect(within(catalog).getByRole("heading", { name: "Agua" })).toBeInTheDocument();
    expect(within(catalog).getByRole("heading", { name: "Plan mensual" })).toBeInTheDocument();
    expect(within(catalog).queryByText("Producto inactivo")).not.toBeInTheDocument();
    expect(within(catalog).queryByText("Plan desactivado")).not.toBeInTheDocument();
  });

  it("searches without accents and filters by category", async () => {
    const { user } = renderNewSale();
    const catalog = await findCatalog();

    await user.type(screen.getByRole("searchbox", { name: "Buscar producto o plan" }), "isotonica");
    expect(within(catalog).getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent)).toEqual([
      "Isotónica",
    ]);

    await user.clear(screen.getByRole("searchbox", { name: "Buscar producto o plan" }));
    await user.click(screen.getByRole("combobox", { name: "Categoría" }));
    await user.click(screen.getByRole("option", { name: "Planes" }));
    expect(within(await findCatalog()).getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent)).toEqual([
      "Plan mensual",
      "Plan semanal",
    ]);
  });

  it("adds, increases, decreases and removes cart lines with the total", async () => {
    const { user } = renderNewSale();
    await findCatalog();

    await user.click(screen.getByRole("button", { name: "Agregar Agua" }));
    await user.click(screen.getByRole("button", { name: "Agregar una unidad de Agua" }));
    expect(within(getCart()).getByText("x2")).toBeInTheDocument();
    expect(within(getCart()).getAllByText(money(6_000)).length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: "Quitar una unidad de Agua" }));
    expect(within(getCart()).getByText("x1")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Quitar Agua del carrito" }));
    expect(within(getCart()).getByText("El carrito está vacío")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cobrar" })).toBeDisabled();
  });

  it("says why an entry cannot be added: sold out, all units in the cart, a plan already added", async () => {
    const { user } = renderNewSale();
    await findCatalog();

    expect(screen.getByRole("button", { name: /Barra agotada: Sin stock/ })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Agregar Isotónica" }));
    await user.click(screen.getByRole("button", { name: "Agregar Isotónica" }));
    expect(
      screen.getByRole("button", { name: /Isotónica: Ya están en el carrito todas las unidades disponibles/ }),
    ).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Agregar Plan mensual" }));
    expect(screen.getByRole("button", { name: /Plan semanal: Ya hay un plan en el carrito/ })).toBeDisabled();
    expect(within(getCart()).getByText("Membresía")).toBeInTheDocument();
  });

  it("goes to charge keeping the cart, and cancelling empties it and returns to the list", async () => {
    const { user } = renderNewSale();
    await findCatalog();
    await user.click(screen.getByRole("button", { name: "Agregar Agua" }));

    await user.click(screen.getByRole("button", { name: "Cobrar" }));
    expect(await screen.findByRole("heading", { name: "Cobrar venta" })).toBeInTheDocument();
    expect(useSaleDraftStore.getState().lines).toHaveLength(1);
  });

  it("cancelling the sale empties the cart and returns to the list", async () => {
    const { user } = renderNewSale();
    await findCatalog();
    await user.click(screen.getByRole("button", { name: "Agregar Agua" }));

    await user.click(screen.getByRole("button", { name: "Cancelar venta" }));

    expect(await screen.findByRole("heading", { name: "Listado de ventas" })).toBeInTheDocument();
    expect(useSaleDraftStore.getState().lines).toEqual([]);
  });

  it("asks to open the register when none is open and does not load the catalog", async () => {
    getOpenCashRegister.mockResolvedValue(null);
    renderNewSale();

    expect(await screen.findByRole("heading", { name: "No hay caja abierta" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Abrir caja" })).toHaveAttribute("href", "/abrir");
    expect(getProducts).not.toHaveBeenCalled();
  });

  it("shows a skeleton while the catalog loads and an error with retry", async () => {
    getProducts.mockRejectedValueOnce(new Error("Servidor caído"));
    const { user } = renderNewSale();

    expect(await screen.findByRole("status", { name: "Cargando catálogo" })).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "No pudimos cargar el catálogo" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await findCatalog()).toBeInTheDocument();
  });

  it("shows an empty state when nothing can be sold", async () => {
    getProducts.mockResolvedValue([]);
    getMembershipPlans.mockResolvedValue([]);
    renderNewSale();

    expect(await screen.findByRole("heading", { name: "No hay productos ni planes para vender" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir a productos" })).toHaveAttribute("href", "/productos");
  });

  it("tells when the previous uncertain sale turned out registered", async () => {
    const queryClient = createTestQueryClient();
    getSaleAttemptStore().setRecord({
      status: "registered",
      saleId: "sale-found",
      attempt: {
        request: { paymentType: "CASH", body: { cashRegisterId: OPEN_REGISTER_ID, items: [], paymentMethod: "CASH" } },
        idempotencyKey: "attempt-key-1",
        knownSaleIds: [],
        userId: "user-1",
        sentAtMilliseconds: 0,
        calendarDay: "2026-12-09",
      },
    });
    const { user } = renderNewSale(queryClient);

    expect(await screen.findByText("La venta anterior sí quedó registrada")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver la venta registrada" })).toHaveAttribute("href", "/ventas/sale-found");

    await user.click(screen.getByRole("button", { name: "Entendido" }));
    act(() => undefined);
    expect(screen.queryByText("La venta anterior sí quedó registrada")).not.toBeInTheDocument();
  });

  it("says a sale whose answer could not be read was registered, with today's sales at hand", async () => {
    getSaleAttemptStore().setRecord({
      status: "registered-unconfirmed",
      attempt: {
        request: { paymentType: "CASH", body: { cashRegisterId: OPEN_REGISTER_ID, items: [], paymentMethod: "CASH" } },
        idempotencyKey: "attempt-key-1",
        knownSaleIds: [],
        userId: "user-1",
        sentAtMilliseconds: 0,
        calendarDay: "2026-12-09",
        isAcknowledged: true,
      },
    });
    const { user } = renderNewSale(createTestQueryClient());

    expect(await screen.findByText("La venta anterior quedó registrada")).toBeInTheDocument();
    expect(screen.getByText(/no pudimos leer la respuesta/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver las ventas de hoy" })).toHaveAttribute("href", "/ventas");

    await user.click(screen.getByRole("button", { name: "Entendido" }));
    expect(screen.queryByText("La venta anterior quedó registrada")).not.toBeInTheDocument();
  });
});
