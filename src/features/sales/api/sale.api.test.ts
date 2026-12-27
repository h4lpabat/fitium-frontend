import { beforeEach, describe, expect, it, vi } from "vitest";

const { get } = vi.hoisted(() => ({
  get: vi.fn(),
}));

vi.mock("@/shared/api/http", () => ({
  http: { get },
  getApiErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

import { AxiosError, AxiosHeaders } from "axios";

import { buildCancelledSaleDetailPayload } from "../test/sale-detail-fixtures";
import {
  findSaleByNumber,
  getAllSales,
  getAllSalesWithConsistency,
  getSaleById,
  getSaleDetailErrorMessage,
  getSales,
  getSalesListErrorMessage,
  isSaleNotFoundError,
} from "./sale.api";
import { INCOMPLETE_SALE_DETAIL_RESPONSE_MESSAGE } from "./sale-response";

function buildSaleSummaryPayload(id: string) {
  return {
    id,
    cashRegisterId: "cash-1",
    userId: "user-1",
    customerId: null,
    paymentType: "CASH",
    status: "PAID",
    total: 100_000,
    pendingBalance: 0,
    createdAt: "2026-12-06T15:00:00.000Z",
    cancelledAt: null,
    cancelledById: null,
    cancellationReason: null,
    saleNumber: 45,
  };
}

function buildEnvelope(payload: unknown) {
  return { data: { success: true, data: payload } };
}

function buildPage(saleIds: string[], pageNumber: number, total: number) {
  return {
    items: saleIds.map(buildSaleSummaryPayload),
    page: pageNumber,
    pageSize: 100,
    total,
  };
}

beforeEach(() => {
  get.mockReset();
});

describe("getSales", () => {
  it("sends only the GET /sales query params and validates the page", async () => {
    get.mockResolvedValue(buildEnvelope(buildPage(["sale-1"], 1, 1)));

    await expect(
      getSales({
        startDate: "2026-12-06",
        endDate: "2026-12-06",
        cashRegisterId: "cash-1",
        status: "PENDING",
        page: 1,
        pageSize: 100,
      }),
    ).resolves.toMatchObject({ total: 1 });
    expect(get).toHaveBeenCalledWith("/sales", {
      params: {
        startDate: "2026-12-06",
        endDate: "2026-12-06",
        cashRegisterId: "cash-1",
        status: "PENDING",
        page: 1,
        pageSize: 100,
      },
    });
  });
});

describe("findSaleByNumber", () => {
  it("asks for the single sale with that number", async () => {
    get.mockResolvedValue(buildEnvelope(buildPage(["sale-1"], 1, 1)));

    await expect(findSaleByNumber(45)).resolves.toMatchObject({ id: "sale-1" });
    expect(get).toHaveBeenCalledWith("/sales", {
      params: { saleNumber: 45, page: 1, pageSize: 1 },
      signal: undefined,
    });
  });

  it("resolves to null when no sale has that number", async () => {
    get.mockResolvedValue(buildEnvelope(buildPage([], 1, 0)));

    await expect(findSaleByNumber(999)).resolves.toBeNull();
  });
});

describe("getAllSales", () => {
  it("walks the pages of 100 until it gathers the filtered total", async () => {
    const firstPageIds = Array.from(
      { length: 100 },
      (_, index) => `sale-${index + 1}`,
    );
    get
      .mockResolvedValueOnce(buildEnvelope(buildPage(firstPageIds, 1, 101)))
      .mockResolvedValueOnce(buildEnvelope(buildPage(["sale-101"], 2, 101)));

    const sales = await getAllSales({
      startDate: "2026-12-06",
      endDate: "2026-12-06",
    });

    expect(sales).toHaveLength(101);
    expect(get).toHaveBeenNthCalledWith(1, "/sales", {
      params: {
        startDate: "2026-12-06",
        endDate: "2026-12-06",
        page: 1,
        pageSize: 100,
      },
    });
    expect(get).toHaveBeenNthCalledWith(2, "/sales", {
      params: {
        startDate: "2026-12-06",
        endDate: "2026-12-06",
        page: 2,
        pageSize: 100,
      },
    });
  });

  it("drops duplicates when a new sale shifts the offset pages while paging", async () => {
    const firstPageIds = Array.from(
      { length: 100 },
      (_, index) => `sale-${index + 1}`,
    );
    // A sale made between both requests pushes sale-100 onto page 2. The
    // count no longer matches the total, so the walk repeats once.
    get
      .mockResolvedValueOnce(buildEnvelope(buildPage(firstPageIds, 1, 101)))
      .mockResolvedValueOnce(
        buildEnvelope(buildPage(["sale-100", "sale-101"], 2, 102)),
      )
      .mockResolvedValueOnce(buildEnvelope(buildPage(firstPageIds, 1, 101)))
      .mockResolvedValueOnce(buildEnvelope(buildPage(["sale-101"], 2, 101)));

    const sales = await getAllSales({
      startDate: "2026-12-06",
      endDate: "2026-12-06",
    });

    expect(sales).toHaveLength(101);
    expect(sales.filter((sale) => sale.id === "sale-100")).toHaveLength(1);
  });

  it("walks once more when a sale leaves the filter mid-walk and another one is skipped", async () => {
    const firstPageIds = Array.from(
      { length: 100 },
      (_, index) => `sale-${index + 1}`,
    );
    const pendingAfterPaymentIds = [
      ...firstPageIds.filter((saleId) => saleId !== "sale-5"),
      "sale-101",
    ];
    // status=PENDING: sale-5 is paid between both requests, sale-101 moves up
    // onto page 1 and is never fetched; sale-5 would stay listed as pending.
    get
      .mockResolvedValueOnce(buildEnvelope(buildPage(firstPageIds, 1, 101)))
      .mockResolvedValueOnce(buildEnvelope(buildPage([], 2, 100)))
      .mockResolvedValueOnce(
        buildEnvelope(buildPage(pendingAfterPaymentIds, 1, 100)),
      );

    const sales = await getAllSales({
      startDate: "2026-12-06",
      endDate: "2026-12-06",
      status: "PENDING",
    });

    expect(get).toHaveBeenCalledTimes(3);
    expect(sales.map((sale) => sale.id)).toContain("sale-101");
    expect(sales.map((sale) => sale.id)).not.toContain("sale-5");
    expect(sales).toHaveLength(100);
  });

  it("repeats the walk at most once, even if the sales keep changing", async () => {
    // Every page reports a different total: the walk never settles.
    let reportedTotal = 101;
    get.mockImplementation(() => {
      reportedTotal += 1;
      return Promise.resolve(
        buildEnvelope(buildPage(["sale-1"], 1, reportedTotal)),
      );
    });

    const sales = await getAllSales({
      startDate: "2026-12-06",
      endDate: "2026-12-06",
    });

    expect(sales.length).toBeGreaterThan(0);
    // Two walks of two pages each (total above 100 means two pages).
    expect(get).toHaveBeenCalledTimes(4);
  });

  it("reports a settled walk as consistent", async () => {
    get.mockResolvedValue(buildEnvelope(buildPage(["sale-1", "sale-2"], 1, 2)));

    const walk = await getAllSalesWithConsistency({
      startDate: "2026-12-06",
      endDate: "2026-12-06",
    });

    expect(walk.isConsistent).toBe(true);
    expect(walk.sales.map((sale) => sale.id)).toEqual(["sale-1", "sale-2"]);
  });

  it("reports the second walk as inconsistent when the sales never settle", async () => {
    let reportedTotal = 101;
    get.mockImplementation(() => {
      reportedTotal += 1;
      return Promise.resolve(
        buildEnvelope(buildPage(["sale-1"], 1, reportedTotal)),
      );
    });

    const walk = await getAllSalesWithConsistency({
      startDate: "2026-12-06",
      endDate: "2026-12-06",
    });

    expect(get).toHaveBeenCalledTimes(4);
    expect(walk.isConsistent).toBe(false);
  });

  it("forwards the abort signal and stops walking pages once aborted", async () => {
    const abortController = new AbortController();
    const firstPageIds = Array.from(
      { length: 100 },
      (_, index) => `sale-${index + 1}`,
    );
    get.mockImplementationOnce(() => {
      // The user changes day while the first page is on its way.
      abortController.abort();
      return Promise.resolve(buildEnvelope(buildPage(firstPageIds, 1, 250)));
    });

    await expect(
      getAllSales(
        { startDate: "2026-12-06", endDate: "2026-12-06" },
        abortController.signal,
      ),
    ).rejects.toThrowError();
    expect(get).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledWith("/sales", {
      params: {
        startDate: "2026-12-06",
        endDate: "2026-12-06",
        page: 1,
        pageSize: 100,
      },
      signal: abortController.signal,
    });
  });

  it("refuses to run without a date range (never an unbounded query)", async () => {
    await expect(
      getAllSales({} as Parameters<typeof getAllSales>[0]),
    ).rejects.toThrowError(
      "Elige un día para consultar las ventas e inténtalo de nuevo.",
    );
    expect(get).not.toHaveBeenCalled();
  });
});

describe("getSalesListErrorMessage", () => {
  it("falls back to a human message", () => {
    expect(getSalesListErrorMessage(new Error("boom"))).toBe(
      "No se pudieron cargar las ventas. Inténtalo de nuevo.",
    );
  });
});

describe("getSaleById", () => {
  it("requests GET /sales/:id and validates the full sale", async () => {
    const controller = new AbortController();
    get.mockResolvedValue(buildEnvelope(buildCancelledSaleDetailPayload()));

    const sale = await getSaleById("sale-1", controller.signal);

    expect(get).toHaveBeenCalledWith("/sales/sale-1", {
      signal: controller.signal,
    });
    expect(sale.cancellationReason).toBe("Cliente pidió la devolución");
    expect(sale.items).toHaveLength(2);
  });

  it("rejects a malformed sale with the incomplete-data message", async () => {
    get.mockResolvedValue(buildEnvelope({ id: "sale-1" }));

    await expect(getSaleById("sale-1")).rejects.toThrowError(
      INCOMPLETE_SALE_DETAIL_RESPONSE_MESSAGE,
    );
  });
});

describe("isSaleNotFoundError", () => {
  function buildHttpError(status: number) {
    return new AxiosError("Request failed", "ERR_BAD_REQUEST", undefined, null, {
      status,
      statusText: "",
      headers: {},
      config: { headers: new AxiosHeaders() },
      data: { success: false, message: "Venta no encontrada" },
    });
  }

  it("is true when the sale does not exist (404) or the id is not valid (400)", () => {
    expect(isSaleNotFoundError(buildHttpError(404))).toBe(true);
    expect(isSaleNotFoundError(buildHttpError(400))).toBe(true);
  });

  it("is false for server, network and non-HTTP errors", () => {
    expect(isSaleNotFoundError(buildHttpError(500))).toBe(false);
    expect(
      isSaleNotFoundError(new AxiosError("Network Error", "ERR_NETWORK")),
    ).toBe(false);
    expect(isSaleNotFoundError(new Error("boom"))).toBe(false);
  });
});

describe("getSaleDetailErrorMessage", () => {
  it("falls back to a human message", () => {
    expect(getSaleDetailErrorMessage(new Error("boom"))).toBe(
      "No se pudo cargar la venta. Inténtalo de nuevo.",
    );
  });
});
