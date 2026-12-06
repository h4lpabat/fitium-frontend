import { beforeEach, describe, expect, it, vi } from "vitest";

const { get } = vi.hoisted(() => ({ get: vi.fn() }));

vi.mock("@/shared/api/http", () => ({
  http: { get },
  getApiErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

import { getCustomerHistory } from "./customer.api";

beforeEach(() => {
  get.mockReset();
});

describe("getCustomerHistory", () => {
  it("normaliza la respuesta agregada, ordena las ventas y elige la membresía activa", async () => {
    get.mockResolvedValue({
      data: {
        data: {
          customer: {
            id: "cus-1",
            firstName: "Lucía",
            lastName: "Fernández",
            email: null,
            phone: null,
            isActive: true,
          },
          sales: [
            {
              id: "sale-old",
              createdAt: "2026-11-01T10:00:00.000Z",
              paymentType: "installments",
              total: "200000",
              pendingBalance: "50000",
              status: "pending",
            },
            {
              id: "sale-new",
              createdAt: "2026-11-20T10:00:00.000Z",
              paymentType: "cash",
              total: "120000",
              pendingBalance: 0,
              status: "paid",
            },
            {
              id: "sale-cancelled",
              createdAt: "2026-10-01T10:00:00.000Z",
              paymentType: "cash",
              total: 90000,
              pendingBalance: 90000,
              status: "cancelled",
            },
          ],
          memberships: [
            {
              id: "mem-old",
              planName: "Plan viejo",
              startDate: "2026-01-01",
              endDate: "2026-02-01",
              status: "expired",
            },
            {
              id: "mem-active",
              plan: { name: "Plan Mensual" },
              startDate: "2026-11-01",
              endDate: "2026-12-01",
              status: "active",
            },
          ],
        },
      },
    });

    const history = await getCustomerHistory("cus-1");

    expect(get).toHaveBeenCalledWith("/customers/cus-1/history");
    expect(history.sales.map((sale) => sale.id)).toEqual([
      "sale-new",
      "sale-old",
      "sale-cancelled",
    ]);
    expect(history.sales[1]).toMatchObject({
      total: 200000,
      pendingBalance: 50000,
      paymentType: "INSTALLMENTS",
      status: "PENDING",
    });
    // La venta cancelada no suma al saldo pendiente.
    expect(history.pendingBalance).toBe(50000);
    expect(history.currentMembership).toMatchObject({
      id: "mem-active",
      planName: "Plan Mensual",
      status: "ACTIVE",
      startDate: "2026-11-01T00:00:00.000Z",
    });
    expect(history.customer.status).toBe(true);
  });

  it("respeta un saldo de cero y una ausencia explícita de membresía", async () => {
    get.mockResolvedValue({
      data: {
        data: {
          customer: {
            id: "cus-2",
            firstName: "Carlos",
            lastName: "Ramírez",
            status: false,
          },
          pendingBalance: "0",
          currentMembership: null,
          sales: [],
        },
      },
    });

    const history = await getCustomerHistory("cus-2");

    expect(history.pendingBalance).toBe(0);
    expect(history.currentMembership).toBeNull();
    expect(history.sales).toEqual([]);
    expect(history.customer).toMatchObject({
      id: "cus-2",
      email: null,
      phone: null,
      status: false,
    });
  });

  it("tolera una respuesta sin datos y usa el id de la ruta", async () => {
    get.mockResolvedValue({ data: { data: {} } });

    const history = await getCustomerHistory("cus-3");

    expect(history.customer).toMatchObject({
      id: "cus-3",
      firstName: "",
      lastName: "",
      status: true,
    });
    expect(history.pendingBalance).toBe(0);
    expect(history.currentMembership).toBeNull();
    expect(history.sales).toEqual([]);
  });
});
