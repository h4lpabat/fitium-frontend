import { AxiosError, AxiosHeaders } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { post } = vi.hoisted(() => ({ post: vi.fn() }));

vi.mock("@/shared/api/http", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/api/http")>()),
  http: { post },
}));

import { UNCERTAIN_WRITE_MESSAGE } from "@/shared/api/http";

import {
  CREATED_SALE_ID,
  CUSTOMER_ID,
  OPEN_REGISTER_ID,
  buildCreatedSalePayload,
} from "../test/create-sale-fixtures";
import { WATER_PRODUCT_ID } from "../test/sale-cart-fixtures";
import {
  createSale,
  getCreateSaleErrorCode,
  getCreateSaleErrorMessage,
  isCatalogChangedSaleError,
} from "./create-sale.api";
import { InvalidCreatedSaleResponseError } from "./create-sale-response";

const postMock = post;
const IDEMPOTENCY_KEY = "5d1f7c2e-8b3a-4f6d-9e0c-1a2b3c4d5e6f";
const idempotencyHeaders = { headers: { "Idempotency-Key": IDEMPOTENCY_KEY } };
const saleLines = [{ productId: WATER_PRODUCT_ID, quantity: 2 }];

function buildHttpError(status: number, code: string) {
  return new AxiosError("Request failed", "ERR_BAD_REQUEST", undefined, null, {
    status,
    statusText: "",
    headers: {},
    config: { headers: new AxiosHeaders() },
    data: { success: false, statusCode: status, code, message: "technical" },
  });
}

beforeEach(() => {
  postMock.mockReset();
});

describe("createSale", () => {
  it("posts a cash sale to /sales/cash and parses the created sale", async () => {
    postMock.mockResolvedValue({ data: { data: buildCreatedSalePayload() } });

    const createdSale = await createSale({
      paymentType: "CASH",
      body: {
        cashRegisterId: OPEN_REGISTER_ID,
        customerId: CUSTOMER_ID,
        items: saleLines,
        paymentMethod: "CASH",
      },
    }, IDEMPOTENCY_KEY);

    // The attempt's key: a retry with the same key returns the same sale.
    expect(postMock).toHaveBeenCalledWith(
      "/sales/cash",
      {
        cashRegisterId: OPEN_REGISTER_ID,
        customerId: CUSTOMER_ID,
        items: saleLines,
        paymentMethod: "CASH",
      },
      idempotencyHeaders,
    );
    expect(createdSale.id).toBe(CREATED_SALE_ID);
    expect(createdSale.memberships[0].endDate).toBe("2027-01-09");
  });

  it("posts an installments sale to /sales/installments", async () => {
    postMock.mockResolvedValue({
      data: {
        data: buildCreatedSalePayload({
          paymentType: "INSTALLMENTS",
          status: "PENDING",
          pendingBalance: 36_000,
          payments: [{ amount: 50_000, method: "TRANSFER" }],
        }),
      },
    });

    const body = {
      cashRegisterId: OPEN_REGISTER_ID,
      customerId: CUSTOMER_ID,
      items: saleLines,
      initialPayment: { amount: 50_000, method: "TRANSFER" as const },
    };
    const createdSale = await createSale({ paymentType: "INSTALLMENTS", body }, IDEMPOTENCY_KEY);

    expect(postMock).toHaveBeenCalledWith("/sales/installments", body, idempotencyHeaders);
    expect(createdSale.pendingBalance).toBe(36_000);
  });

  it("marks a malformed success answer as created, keeping the sale id when it can be read", async () => {
    postMock.mockResolvedValue({
      data: { data: buildCreatedSalePayload({ total: "86000" }) },
    });

    const failure = await createSale({
      paymentType: "CASH",
      body: { cashRegisterId: OPEN_REGISTER_ID, items: saleLines, paymentMethod: "CASH" },
    }, IDEMPOTENCY_KEY).catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(InvalidCreatedSaleResponseError);
    expect((failure as InvalidCreatedSaleResponseError).saleId).toBe(CREATED_SALE_ID);
  });

  it("has no sale id when the malformed answer does not carry one", async () => {
    postMock.mockResolvedValue({ data: { data: null } });

    const failure = await createSale({
      paymentType: "CASH",
      body: { cashRegisterId: OPEN_REGISTER_ID, items: saleLines, paymentMethod: "CASH" },
    }, IDEMPOTENCY_KEY).catch((error: unknown) => error);

    expect((failure as InvalidCreatedSaleResponseError).saleId).toBeNull();
  });
});

describe("create sale errors", () => {
  it("translates each backend refusal into a plain explanation", () => {
    expect(getCreateSaleErrorMessage(buildHttpError(409, "SALE_CASH_REGISTER_NOT_OPEN"))).toMatch(
      /no hay una caja abierta/i,
    );
    expect(getCreateSaleErrorMessage(buildHttpError(409, "INVENTORY_INSUFFICIENT_STOCK"))).toMatch(
      /no alcanza el stock/i,
    );
    expect(getCreateSaleErrorMessage(buildHttpError(409, "SALE_PLAN_INACTIVE"))).toMatch(
      /plan.*desactivado/i,
    );
    expect(
      getCreateSaleErrorMessage(buildHttpError(400, "SALE_INITIAL_PAYMENT_NOT_LESS_THAN_TOTAL")),
    ).toMatch(/menor que el total/i);
    expect(getCreateSaleErrorMessage(buildHttpError(409, "IDEMPOTENCY_KEY_REUSED"))).toBe(
      "Este cobro ya se usó para otra venta distinta, así que no se registró nada nuevo. Revisa las ventas de hoy antes de volver a cobrar.",
    );
    expect(getCreateSaleErrorCode(buildHttpError(409, "SALE_CUSTOMER_INACTIVE"))).toBe(
      "SALE_CUSTOMER_INACTIVE",
    );
  });

  it("keeps the uncertain-write message for a timeout after sending", () => {
    const timeout = new AxiosError("timeout", "ECONNABORTED", {
      method: "post",
      url: "/sales/cash",
      headers: new AxiosHeaders(),
    });

    expect(getCreateSaleErrorMessage(timeout)).toBe(UNCERTAIN_WRITE_MESSAGE);
  });

  it("knows which refusals mean the catalog changed", () => {
    expect(isCatalogChangedSaleError(buildHttpError(409, "SALE_PRODUCT_INACTIVE"))).toBe(true);
    expect(isCatalogChangedSaleError(buildHttpError(409, "INVENTORY_INSUFFICIENT_STOCK"))).toBe(true);
    expect(isCatalogChangedSaleError(buildHttpError(404, "SALE_PLAN_NOT_FOUND"))).toBe(true);
    expect(isCatalogChangedSaleError(buildHttpError(409, "SALE_CASH_REGISTER_NOT_OPEN"))).toBe(false);
  });
});
