import { beforeEach, describe, expect, it, vi } from "vitest";

const { get, post, patch } = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
}));

vi.mock("@/shared/api/http", () => ({
  http: { get, post, patch },
  getApiErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

import {
  changeStatusCustomer,
  createCustomer,
  editCustomer,
  getCustomerById,
  getCustomerHistory,
  getCustomers,
  isCustomerNotFoundError,
} from "./customer.api";
import { AxiosError, AxiosHeaders } from "axios";

const INCOMPLETE_RESPONSE_MESSAGE =
  /El servidor envió datos de clientes incompletos/;

/** Customer exactly as the agreed backend contract returns it. */
const contractCustomer = {
  id: "cus-1",
  firstName: "Lucía",
  lastName: "Fernández",
  email: null,
  phone: "3001234567",
  status: false,
};

/** Shape the old backend sent: no `status`. Must never become "Activo". */
const customerWithoutStatus = {
  id: "cus-1",
  firstName: "Lucía",
  lastName: "Fernández",
  email: null,
  phone: null,
};

function envelope(payload: unknown) {
  return { data: { success: true, data: payload } };
}

beforeEach(() => {
  get.mockReset();
  post.mockReset();
  patch.mockReset();
});

describe("getCustomers", () => {
  it("returns the customers with the status sent by the server", async () => {
    get.mockResolvedValue(envelope([contractCustomer]));

    await expect(getCustomers()).resolves.toEqual([contractCustomer]);
    expect(get).toHaveBeenCalledWith("/customers");
  });

  it("fails loudly when a customer comes without status", async () => {
    get.mockResolvedValue(envelope([customerWithoutStatus]));

    await expect(getCustomers()).rejects.toThrow(INCOMPLETE_RESPONSE_MESSAGE);
  });

  it("fails loudly when the old `isActive` field replaces `status`", async () => {
    get.mockResolvedValue(
      envelope([{ ...customerWithoutStatus, isActive: true }]),
    );

    await expect(getCustomers()).rejects.toThrow(INCOMPLETE_RESPONSE_MESSAGE);
  });

  it("fails loudly when the list is not an array", async () => {
    get.mockResolvedValue(envelope(null));

    await expect(getCustomers()).rejects.toThrow(INCOMPLETE_RESPONSE_MESSAGE);
  });
});

describe("getCustomerById", () => {
  it("returns the customer exactly as the contract", async () => {
    get.mockResolvedValue(envelope(contractCustomer));

    await expect(getCustomerById("cus-1")).resolves.toEqual(contractCustomer);
    expect(get).toHaveBeenCalledWith("/customers/cus-1");
  });

  it("fails loudly instead of assuming the customer is active", async () => {
    get.mockResolvedValue(envelope(customerWithoutStatus));

    await expect(getCustomerById("cus-1")).rejects.toThrow(
      INCOMPLETE_RESPONSE_MESSAGE,
    );
  });
});

describe("createCustomer / editCustomer", () => {
  const payload = { firstName: "Lucía", lastName: "Fernández" };

  it("returns the created customer from the full response", async () => {
    post.mockResolvedValue(envelope(contractCustomer));

    await expect(createCustomer(payload)).resolves.toEqual(contractCustomer);
    expect(post).toHaveBeenCalledWith("/customers", payload);
  });

  it("fails loudly on a partial create response", async () => {
    post.mockResolvedValue(
      envelope({ id: "cus-1", firstName: "Lucía", lastName: "Fernández" }),
    );

    await expect(createCustomer(payload)).rejects.toThrow(
      INCOMPLETE_RESPONSE_MESSAGE,
    );
  });

  it("returns the edited customer from the full response", async () => {
    patch.mockResolvedValue(envelope(contractCustomer));

    await expect(editCustomer("cus-1", payload)).resolves.toEqual(
      contractCustomer,
    );
    expect(patch).toHaveBeenCalledWith("/customers/cus-1", payload);
  });
});

describe("changeStatusCustomer", () => {
  it("sends the target status so the change is idempotent", async () => {
    patch.mockResolvedValue(envelope(contractCustomer));

    await expect(changeStatusCustomer("cus-1", false)).resolves.toEqual(
      contractCustomer,
    );
    expect(patch).toHaveBeenCalledWith("/customers/change-status/cus-1", {
      status: false,
    });
  });
});

describe("getCustomerHistory", () => {
  const contractHistory = {
    customer: { ...contractCustomer, status: true },
    pendingBalance: 50000,
    currentMembership: {
      id: "mem-active",
      planName: "Plan Mensual",
      startDate: "2026-11-01T05:00:00.000Z",
      endDate: "2026-12-01T05:00:00.000Z",
      status: "ACTIVE",
    },
    sales: [
      {
        id: "sale-old",
        createdAt: "2026-11-01T10:00:00.000Z",
        saleNumber: 45,
        paymentType: "INSTALLMENTS",
        total: 200000,
        pendingBalance: 50000,
        status: "PENDING",
      },
      {
        id: "sale-new",
        createdAt: "2026-11-20T10:00:00.000Z",
        saleNumber: 45,
        paymentType: "CASH",
        total: 120000,
        pendingBalance: 0,
        status: "PAID",
      },
    ],
  };

  it("maps the contract payload and lists the newest sale first", async () => {
    get.mockResolvedValue(envelope(contractHistory));

    const history = await getCustomerHistory("cus-1");

    expect(get).toHaveBeenCalledWith("/customers/cus-1/history");
    expect(history.customer).toEqual({ ...contractCustomer, status: true });
    expect(history.pendingBalance).toBe(50000);
    expect(history.currentMembership).toEqual(
      contractHistory.currentMembership,
    );
    expect(history.sales.map((sale) => sale.id)).toEqual([
      "sale-new",
      "sale-old",
    ]);
    expect(history.sales[1]).toEqual(contractHistory.sales[0]);
  });

  it("keeps a zero balance and an explicit absence of membership", async () => {
    get.mockResolvedValue(
      envelope({
        ...contractHistory,
        pendingBalance: 0,
        currentMembership: null,
        sales: [],
      }),
    );

    const history = await getCustomerHistory("cus-1");

    expect(history.pendingBalance).toBe(0);
    expect(history.currentMembership).toBeNull();
    expect(history.sales).toEqual([]);
  });

  it("shows a neutral plan name when the plan has no name", async () => {
    get.mockResolvedValue(
      envelope({
        ...contractHistory,
        currentMembership: {
          ...contractHistory.currentMembership,
          planName: null,
        },
      }),
    );

    const history = await getCustomerHistory("cus-1");

    expect(history.currentMembership?.planName).toBe("Plan sin nombre");
  });

  it.each([
    ["an empty payload", {}],
    ["a missing customer", { ...contractHistory, customer: undefined }],
    [
      "a customer without status",
      { ...contractHistory, customer: customerWithoutStatus },
    ],
    [
      "a missing pending balance",
      { ...contractHistory, pendingBalance: undefined },
    ],
    [
      "a missing current membership field",
      { ...contractHistory, currentMembership: undefined },
    ],
    [
      "an unknown sale status",
      {
        ...contractHistory,
        sales: [{ ...contractHistory.sales[0], status: "pending" }],
      },
    ],
    [
      "a sale total sent as text",
      {
        ...contractHistory,
        sales: [{ ...contractHistory.sales[0], total: "200000" }],
      },
    ],
  ])("fails loudly on %s", async (_case, payload) => {
    get.mockResolvedValue(envelope(payload));

    await expect(getCustomerHistory("cus-1")).rejects.toThrow(
      INCOMPLETE_RESPONSE_MESSAGE,
    );
  });
});

describe("isCustomerNotFoundError", () => {
  function buildHttpError(status: number) {
    return new AxiosError("Request failed", "ERR_BAD_REQUEST", undefined, null, {
      status,
      statusText: "",
      headers: {},
      config: { headers: new AxiosHeaders() },
      data: { success: false, message: "Cliente no encontrado" },
    });
  }

  it("is true only when the server says the customer does not exist (404)", () => {
    expect(isCustomerNotFoundError(buildHttpError(404))).toBe(true);
    expect(isCustomerNotFoundError(buildHttpError(500))).toBe(false);
    expect(
      isCustomerNotFoundError(new AxiosError("Network Error", "ERR_NETWORK")),
    ).toBe(false);
    expect(isCustomerNotFoundError(new Error("boom"))).toBe(false);
  });
});
