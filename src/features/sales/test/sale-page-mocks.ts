import { buildPlanRow, buildProductRow, MONTHLY_PLAN_ID, PROTEIN_PRODUCT_ID, WATER_PRODUCT_ID, WEEKLY_PLAN_ID } from "./sale-cart-fixtures";
import { OPEN_REGISTER_ID } from "./create-sale-fixtures";

/** Test fixtures shared by the new sale and charge page tests. */
export const openRegister = {
  id: OPEN_REGISTER_ID,
  registerNumber: 12,
  initialAmount: 100_000,
  openedAt: "2026-12-09T13:00:00.000Z",
};

export const ISOTONIC_PRODUCT_ID = "0b8f8a52-6a4c-4bd2-9a57-9f5b0f6f0a03";
export const INACTIVE_PRODUCT_ID = "0b8f8a52-6a4c-4bd2-9a57-9f5b0f6f0a04";
export const SOLD_OUT_PRODUCT_ID = "0b8f8a52-6a4c-4bd2-9a57-9f5b0f6f0a05";
export const INACTIVE_PLAN_ID = "5d1e2f3a-4b5c-4d6e-8f7a-9b0c1d2e3f03";

export const catalogProducts = [
  buildProductRow({ id: WATER_PRODUCT_ID, name: "Agua", price: 3_000, stock: 10 }),
  buildProductRow({ id: ISOTONIC_PRODUCT_ID, name: "Isotónica", price: 5_000, stock: 2 }),
  buildProductRow({
    id: PROTEIN_PRODUCT_ID,
    name: "Proteína",
    price: 120_000,
    stock: 5,
    category: { id: "category-supplements", name: "Suplementos" },
  }),
  buildProductRow({ id: INACTIVE_PRODUCT_ID, name: "Producto inactivo", isActive: false }),
  buildProductRow({ id: SOLD_OUT_PRODUCT_ID, name: "Barra agotada", stock: 0 }),
];

export const catalogPlans = [
  buildPlanRow({ id: MONTHLY_PLAN_ID, name: "Plan Mensual", price: 80_000 }),
  buildPlanRow({
    id: WEEKLY_PLAN_ID,
    name: "Plan Semanal",
    price: 25_000,
    durationMonths: 0,
    durationDays: 7,
  }),
  buildPlanRow({ id: INACTIVE_PLAN_ID, name: "Plan desactivado", status: false }),
];
