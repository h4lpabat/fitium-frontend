import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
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
import { getSaleAttemptStore } from "./sale-attempt-store";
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
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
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

beforeEach(() => {
  vi.clearAllMocks();
  resetSaleDraft();
  useSaleDraftStore.getState().replaceLines([buildCartLine(buildProductEntry(), 2)]);
  useAuthStore.setState({ user: { id: "user-1", name: "Caja" } });
  getAllSales.mockResolvedValue([{ id: "old-sale" }]);
});

describe("useCreateSaleMutation", () => {
  it("reads the day's sales before sending, then registers, empties the cart and refreshes every affected screen", async () => {
    createSale.mockResolvedValue(parseCreatedSaleResponse(buildCreatedSalePayload()));
    const { result, queryClient, invalidateQueries } = renderCreateSaleMutation();

    act(() => result.current.mutate(cashRequest));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(getAllSales.mock.invocationCallOrder[0]).toBeLessThan(
      createSale.mock.invocationCallOrder[0],
    );
    expect(createSale).toHaveBeenCalledWith(cashRequest);
    expect(useSaleDraftStore.getState().lines).toEqual([]);
    expect(getSaleAttemptStore(queryClient).getRecord()).toBeUndefined();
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
    const { result, queryClient } = renderCreateSaleMutation();

    act(() => result.current.mutate(cashRequest));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(createSale).not.toHaveBeenCalled();
    expect(result.current.errorMessage).toMatch(/no se registró nada/i);
    expect(getSaleAttemptStore(queryClient).getRecord()).toBeUndefined();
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
    const { result, queryClient, invalidateQueries } = renderCreateSaleMutation();

    act(() => result.current.mutate(cashRequest));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(getSaleAttemptStore(queryClient).getRecord()).toMatchObject({
      status: "registered",
      saleId: CREATED_SALE_ID,
    });
    expect(useSaleDraftStore.getState().lines).toEqual([]);
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["sales"] });
    expect(checkUncertainSale).not.toHaveBeenCalled();
  });

  it("looks the sale up when a malformed success answer has no readable id", async () => {
    createSale.mockRejectedValue(new InvalidCreatedSaleResponseError(null, null));
    const { result } = renderCreateSaleMutation();

    act(() => result.current.mutate(cashRequest));

    await waitFor(() => expect(checkUncertainSale).toHaveBeenCalledTimes(1));
  });

  it("forgets the attempt after a refusal and reloads the catalog when it changed", async () => {
    createSale.mockRejectedValue(buildHttpError(409, "INVENTORY_INSUFFICIENT_STOCK"));
    const { result, queryClient, invalidateQueries } = renderCreateSaleMutation();

    act(() => result.current.mutate(cashRequest));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(getSaleAttemptStore(queryClient).getRecord()).toBeUndefined();
    expect(result.current.errorMessage).toMatch(/no alcanza el stock/i);
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["products"] });
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["plans"] });
    expect(useSaleDraftStore.getState().lines).toHaveLength(1);
  });
});
