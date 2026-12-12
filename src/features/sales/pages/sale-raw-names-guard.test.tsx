import { screen, waitFor } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useAuthStore } from "@/features/auth";
import { renderWithProviders } from "@/shared/test/render";

import { getSaleAttemptStore, simulateSaleAttemptPageReload } from "../hooks/sale-attempt-store";
import { SALE_DRAFT_STORAGE_KEY, resetSaleDraft, useSaleDraftStore } from "../store/sale-draft-store";
import { CUSTOMER_ID, OPEN_REGISTER_ID } from "../test/create-sale-fixtures";
import { MONTHLY_PLAN_ID, PROTEIN_PRODUCT_ID, buildPlanRow, buildProductRow } from "../test/sale-cart-fixtures";
import { openRegister } from "../test/sale-page-mocks";
import { getRequestSignature } from "../utils/sale-request-signature";
import { ChargeSalePage } from "./charge-sale-page";
import { NewSalePage } from "./new-sale-page";

/**
 * Regression guard: names are formatted only when shown. What the cart keeps,
 * what is sent and what identifies a send must keep the raw stored names.
 */
const mocks = vi.hoisted(() => ({
  getOpenCashRegister: vi.fn(),
  getProducts: vi.fn(),
  getMembershipPlans: vi.fn(),
  getCustomers: vi.fn(),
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
}));
vi.mock("@/features/sales/api/create-sale.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/sales/api/create-sale.api")>()),
  createSale: mocks.createSale,
}));
vi.mock("@/features/sales/api/sale.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/sales/api/sale.api")>()),
  getAllSales: mocks.getAllSales,
}));

const RAW_PRODUCT_NAME = "PROTEÍNA WHEY";
const RAW_PLAN_NAME = "PLAN MENSUAL";
const FORMATTED_NAMES = ["Proteína whey", "Plan mensual", "Suplementos", "Juan Pérez"];

const expectedRequest = {
  paymentType: "CASH",
  body: {
    cashRegisterId: OPEN_REGISTER_ID,
    customerId: CUSTOMER_ID,
    items: [
      { productId: PROTEIN_PRODUCT_ID, quantity: 1 },
      { planId: MONTHLY_PLAN_ID, quantity: 1 },
    ],
    paymentMethod: "CASH",
  },
};

function expectNoFormattedName(serialized: string) {
  for (const formattedName of FORMATTED_NAMES) {
    expect(serialized).not.toContain(formattedName);
  }
}

beforeEach(() => {
  vi.clearAllMocks();
  resetSaleDraft();
  sessionStorage.clear();
  simulateSaleAttemptPageReload();
  useAuthStore.setState({ user: { id: "user-1", name: "Caja" } });
  mocks.getOpenCashRegister.mockResolvedValue(openRegister);
  mocks.getProducts.mockResolvedValue([
    buildProductRow({
      id: PROTEIN_PRODUCT_ID,
      name: RAW_PRODUCT_NAME,
      price: 120_000,
      stock: 5,
      category: { id: "category-supplements", name: "SUPLEMENTOS" },
    }),
  ]);
  mocks.getMembershipPlans.mockResolvedValue([buildPlanRow({ name: RAW_PLAN_NAME })]);
  mocks.getCustomers.mockResolvedValue([
    { id: CUSTOMER_ID, firstName: "JUAN", lastName: "PÉREZ", email: null, phone: null, status: true },
  ]);
  mocks.getAllSales.mockResolvedValue([]);
  // The send never answers: the attempt stays recorded with its request.
  mocks.createSale.mockReturnValue(new Promise(() => {}));
});

describe("Sales raw names guard", () => {
  it("keeps the raw names in the draft, the request body and the attempt signature", async () => {
    const { user } = renderWithProviders(
      <Routes>
        <Route path="/ventas/nueva" element={<NewSalePage />} />
        <Route path="/ventas/nueva/cobrar" element={<ChargeSalePage />} />
      </Routes>,
      { route: "/ventas/nueva" },
    );

    await user.click(await screen.findByRole("button", { name: "Agregar Proteína whey" }));
    await user.click(screen.getByRole("button", { name: "Agregar Plan mensual" }));

    const draftLines = useSaleDraftStore.getState().lines;
    expect(draftLines.map((line) => line.entry.name)).toEqual([RAW_PRODUCT_NAME, RAW_PLAN_NAME]);
    expect(draftLines[0].entry.categoryName).toBe("SUPLEMENTOS");
    const storedDraft = sessionStorage.getItem(SALE_DRAFT_STORAGE_KEY) ?? "";
    expect(storedDraft).toContain(RAW_PRODUCT_NAME);
    expect(storedDraft).toContain(RAW_PLAN_NAME);
    expectNoFormattedName(storedDraft);

    await user.click(screen.getByRole("button", { name: "Cobrar" }));
    await user.click(await screen.findByRole("button", { name: "Seleccionar a Juan Pérez" }));
    await user.click(await screen.findByRole("button", { name: "Confirmar venta" }));

    await waitFor(() => expect(mocks.createSale).toHaveBeenCalledTimes(1));
    expect(mocks.createSale).toHaveBeenCalledWith(expectedRequest, expect.any(String));
    expectNoFormattedName(JSON.stringify(mocks.createSale.mock.calls[0]));

    const attemptRequest = getSaleAttemptStore().getRecord()?.attempt.request;
    expect(attemptRequest).toEqual(expectedRequest);
    expect(getRequestSignature(attemptRequest)).toBe(getRequestSignature(expectedRequest));
    expectNoFormattedName(getRequestSignature(attemptRequest));
    expect(useSaleDraftStore.getState().lines.map((line) => line.entry.name)).toEqual([RAW_PRODUCT_NAME, RAW_PLAN_NAME]);
  });
});
