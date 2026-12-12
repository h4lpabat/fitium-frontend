import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { toast } from "sonner";
import { AxiosError, AxiosHeaders } from "axios";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useAuthStore } from "@/features/auth";
import { createTestQueryClient } from "@/shared/test/render";

import type { CreateSaleRequest } from "../api/create-sale.api";
import {
  InvalidCreatedSaleResponseError,
  parseCreatedSaleResponse,
} from "../api/create-sale-response";
import { resetSaleDraft, useSaleDraftStore } from "../store/sale-draft-store";
import {
  CREATED_SALE_ID,
  OPEN_REGISTER_ID,
  buildCreatedSalePayload,
} from "../test/create-sale-fixtures";
import {
  WATER_PRODUCT_ID,
  buildCartLine,
  buildProductEntry,
} from "../test/sale-cart-fixtures";
import {
  getSaleAttemptStore,
  simulateSaleAttemptPageReload,
  type SaleAttempt,
} from "./sale-attempt-store";
import { useCreateSaleMutation } from "./use-create-sale-mutation";

const { createSale, getAllSales, checkUncertainSale } = vi.hoisted(() => ({
  createSale: vi.fn(),
  getAllSales: vi.fn(),
  checkUncertainSale: vi.fn(),
}));

vi.mock("@/features/sales/api/create-sale.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/sales/api/create-sale.api")>()),
  createSale,
}));

vi.mock("@/features/sales/api/sale.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/sales/api/sale.api")>()),
  getAllSales,
}));

vi.mock("@/features/sales/hooks/check-uncertain-sale", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./check-uncertain-sale")>()),
  checkUncertainSale,
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() },
}));

const cashRequest: CreateSaleRequest = {
  paymentType: "CASH",
  body: {
    cashRegisterId: OPEN_REGISTER_ID,
    items: [{ productId: WATER_PRODUCT_ID, quantity: 2 }],
    paymentMethod: "CASH",
  },
};

function buildHttpError(status: number, code: string) {
  return new AxiosError("Request failed", "ERR_BAD_REQUEST", undefined, null, {
    status,
    statusText: "",
    headers: {},
    config: { headers: new AxiosHeaders() },
    data: { success: false, statusCode: status, code, message: "technical" },
  });
}

function renderCreateSaleMutation() {
  const queryClient = createTestQueryClient();
  const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useCreateSaleMutation(), { wrapper });

  return { result, queryClient, invalidateQueries };
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function buildStoredAttempt(request: CreateSaleRequest): SaleAttempt {
  return {
    idempotencyKey: "attempt-key-1",
    request,
    knownSaleIds: [],
    userId: "user-1",
    sentAtMilliseconds: 0,
    calendarDay: "2026-12-09",
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
  simulateSaleAttemptPageReload();
  resetSaleDraft();
  useSaleDraftStore.getState().replaceLines([buildCartLine(buildProductEntry(), 2)]);
  useAuthStore.setState({ user: { id: "user-1", name: "Caja" } });
  getAllSales.mockResolvedValue([{ id: "old-sale" }]);
});

describe("useCreateSaleMutation", () => {
  it("reads the day's sales before sending, then registers, empties the cart and refreshes every affected screen", async () => {
    createSale.mockResolvedValue(parseCreatedSaleResponse(buildCreatedSalePayload()));
    const { result, invalidateQueries } = renderCreateSaleMutation();

    act(() => result.current.mutate(cashRequest));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(getAllSales.mock.invocationCallOrder[0]).toBeLessThan(
      createSale.mock.invocationCallOrder[0],
    );
    expect(createSale).toHaveBeenCalledWith(cashRequest, expect.stringMatching(UUID_PATTERN));
    expect(useSaleDraftStore.getState().lines).toEqual([]);
    expect(getSaleAttemptStore().getRecord()).toBeUndefined();
    for (const queryKey of [
      ["sales"],
      ["products"],
      ["inventory-movements"],
      ["memberships"],
      ["customers"],
      ["cash-registers"],
    ]) {
      expect(invalidateQueries).toHaveBeenCalledWith({ queryKey });
    }
  });

  it("sends nothing if the day's sales cannot be read first (nothing to compare an uncertain answer with)", async () => {
    getAllSales.mockRejectedValue(new Error("offline"));
    const { result } = renderCreateSaleMutation();

    act(() => result.current.mutate(cashRequest));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(createSale).not.toHaveBeenCalled();
    expect(result.current.errorMessage).toMatch(/no se registró nada/i);
    expect(getSaleAttemptStore().getRecord()).toBeUndefined();
  });

  it("starts the check of an uncertain sale (timeout after sending) and keeps the attempt", async () => {
    createSale.mockRejectedValue(
      new AxiosError("timeout", "ECONNABORTED", {
        method: "post",
        url: "/sales/cash",
        headers: new AxiosHeaders(),
      }),
    );
    const { result } = renderCreateSaleMutation();

    act(() => result.current.mutate(cashRequest));

    await waitFor(() => expect(checkUncertainSale).toHaveBeenCalledTimes(1));
    expect(checkUncertainSale.mock.calls[0][1]).toMatchObject({
      request: cashRequest,
      knownSaleIds: ["old-sale"],
      userId: "user-1",
    });
    expect(useSaleDraftStore.getState().lines).toHaveLength(1);
  });

  it("treats a malformed success answer with an id as registered: cart emptied, never re-sent", async () => {
    createSale.mockRejectedValue(new InvalidCreatedSaleResponseError(CREATED_SALE_ID, null));
    const { result, invalidateQueries } = renderCreateSaleMutation();

    act(() => result.current.mutate(cashRequest));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(getSaleAttemptStore().getRecord()).toMatchObject({
      status: "registered",
      saleId: CREATED_SALE_ID,
    });
    expect(useSaleDraftStore.getState().lines).toEqual([]);
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["sales"] });
    expect(checkUncertainSale).not.toHaveBeenCalled();
  });

  it("looks the sale up when a malformed success answer has no readable id, knowing it was saved", async () => {
    createSale.mockRejectedValue(new InvalidCreatedSaleResponseError(null, null));
    const { result } = renderCreateSaleMutation();

    act(() => result.current.mutate(cashRequest));

    await waitFor(() => expect(checkUncertainSale).toHaveBeenCalledTimes(1));
    expect(checkUncertainSale.mock.calls[0][1]).toMatchObject({ isAcknowledged: true });
  });

  it("empties only the cart that was sent, not a new one started meanwhile", async () => {
    let resolveSale: (createdSale: unknown) => void = () => undefined;
    createSale.mockReturnValue(new Promise((resolve) => { resolveSale = resolve; }));
    const { result } = renderCreateSaleMutation();

    act(() => result.current.mutate(cashRequest));
    await waitFor(() => expect(createSale).toHaveBeenCalledTimes(1));
    act(() => {
      resetSaleDraft();
      useSaleDraftStore.getState().addEntry(buildProductEntry());
    });
    resolveSale(parseCreatedSaleResponse(buildCreatedSalePayload()));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(useSaleDraftStore.getState().lines).toHaveLength(1);
  });

  it("forgets the attempt after a refusal and reloads the catalog when it changed", async () => {
    createSale.mockRejectedValue(buildHttpError(409, "INVENTORY_INSUFFICIENT_STOCK"));
    const { result, invalidateQueries } = renderCreateSaleMutation();

    act(() => result.current.mutate(cashRequest));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(getSaleAttemptStore().getRecord()).toBeUndefined();
    expect(result.current.errorMessage).toMatch(/no alcanza el stock/i);
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["products"] });
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["plans"] });
    expect(useSaleDraftStore.getState().lines).toHaveLength(1);
  });

  it("keeps the attempt and its key in the tab's storage before sending", async () => {
    createSale.mockImplementation(async (_request: CreateSaleRequest, idempotencyKey: string) => {
      // A reload during the request must find the attempt with this key.
      expect(getSaleAttemptStore().getRecord()).toMatchObject({
        status: "sending",
        attempt: { idempotencyKey, request: cashRequest },
      });
      expect(sessionStorage.getItem("fitium:sale-attempt")).toContain(idempotencyKey);
      return parseCreatedSaleResponse(buildCreatedSalePayload());
    });
    const { result } = renderCreateSaleMutation();

    act(() => result.current.mutate(cashRequest));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });

  it("re-sends the same sale with the same key (the server answers with the sale already saved)", async () => {
    getSaleAttemptStore().setRecord({ status: "not-registered", attempt: buildStoredAttempt(cashRequest) });
    createSale.mockResolvedValue(parseCreatedSaleResponse(buildCreatedSalePayload()));
    const { result } = renderCreateSaleMutation();

    act(() => result.current.mutate(structuredClone(cashRequest)));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(createSale).toHaveBeenCalledWith(cashRequest, "attempt-key-1");
  });

  it("uses a new key for a different sale", async () => {
    const otherRequest: CreateSaleRequest = {
      ...cashRequest,
      body: { ...cashRequest.body, paymentMethod: "TRANSFER" },
    };
    getSaleAttemptStore().setRecord({ status: "not-registered", attempt: buildStoredAttempt(otherRequest) });
    createSale.mockResolvedValue(parseCreatedSaleResponse(buildCreatedSalePayload()));
    const { result } = renderCreateSaleMutation();

    act(() => result.current.mutate(cashRequest));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const [, usedKey] = createSale.mock.calls[0];
    expect(usedKey).toMatch(UUID_PATTERN);
    expect(usedKey).not.toBe("attempt-key-1");
  });

  it("explains a reused key and never re-sends on its own", async () => {
    createSale.mockRejectedValue(buildHttpError(409, "IDEMPOTENCY_KEY_REUSED"));
    const { result } = renderCreateSaleMutation();

    act(() => result.current.mutate(cashRequest));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(createSale).toHaveBeenCalledTimes(1);
    expect(result.current.errorMessage).toMatch(/ya se usó para otra venta/);
    expect(getSaleAttemptStore().getRecord()).toBeUndefined();
  });

  it("treats a sale the server replayed (already listed before sending) as this sale, registered: cart emptied, never sent again", async () => {
    getAllSales.mockResolvedValue([{ id: CREATED_SALE_ID }]);
    createSale.mockResolvedValue(parseCreatedSaleResponse(buildCreatedSalePayload()));
    const { result, invalidateQueries } = renderCreateSaleMutation();

    act(() => result.current.mutate(cashRequest));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(getSaleAttemptStore().getRecord()).toMatchObject({
      status: "registered",
      saleId: CREATED_SALE_ID,
    });
    expect(useSaleDraftStore.getState().lines).toEqual([]);
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["sales"] });
    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.info).toHaveBeenCalledWith("Esta venta ya estaba registrada", expect.anything());
  });
});
