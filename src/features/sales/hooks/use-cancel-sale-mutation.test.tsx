import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createTestQueryClient } from "@/shared/test/render";

import { parseSaleDetailResponse } from "../api/sale-response";
import { buildCancelledSaleDetailPayload } from "../test/sale-detail-fixtures";
import { useCancelSaleMutation } from "./use-cancel-sale-mutation";

const { cancelSale } = vi.hoisted(() => ({
  cancelSale: vi.fn(),
}));

vi.mock("@/features/sales/api/cancel-sale.api", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("@/features/sales/api/cancel-sale.api")
  >()),
  cancelSale,
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

const cancelledSale = parseSaleDetailResponse(buildCancelledSaleDetailPayload());

function buildConflictError(code: string) {
  return new AxiosError("Conflict", "ERR_BAD_REQUEST", undefined, null, {
    status: 409,
    statusText: "",
    headers: {},
    config: { headers: new AxiosHeaders() },
    data: { success: false, statusCode: 409, code, message: "technical" },
  });
}

function renderCancelMutation() {
  const queryClient = createTestQueryClient();
  const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");
  const onCancelled = vi.fn();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(
    () => useCancelSaleMutation({ onCancelled }),
    { wrapper },
  );

  return { result, queryClient, invalidateQueries, onCancelled };
}

function invalidatedKeys(
  invalidateQueries: ReturnType<typeof renderCancelMutation>["invalidateQueries"],
) {
  return invalidateQueries.mock.calls.map(([filters]) => filters?.queryKey);
}

describe("useCancelSaleMutation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("cancels with the reason and refreshes every screen the cancellation changes", async () => {
    cancelSale.mockResolvedValue(cancelledSale);
    const { result, invalidateQueries } = renderCancelMutation();

    act(() =>
      result.current.mutate({ saleId: "sale-1", reason: "Venta duplicada" }),
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(cancelSale).toHaveBeenCalledWith("sale-1", "Venta duplicada");
    expect(invalidatedKeys(invalidateQueries)).toEqual(
      expect.arrayContaining([
        ["sales"],
        ["products"],
        ["inventory-movements"],
        ["memberships"],
        ["cash-registers"],
        ["customers"],
      ]),
    );
  });

  it("shows the cancelled sale in the detail right away and tells the caller", async () => {
    cancelSale.mockResolvedValue(cancelledSale);
    const { result, queryClient, onCancelled } = renderCancelMutation();

    act(() =>
      result.current.mutate({ saleId: "sale-1", reason: "Venta duplicada" }),
    );

    await waitFor(() => expect(onCancelled).toHaveBeenCalledWith(cancelledSale));
    expect(queryClient.getQueryData(["sales", "detail", "sale-1"])).toEqual(
      cancelledSale,
    );
    expect(toast.success).toHaveBeenCalledWith("Venta anulada", {
      description:
        "Los productos volvieron al inventario y sus pagos ya no cuentan en la caja.",
    });
  });

  it("keeps a conflict inline, in plain Spanish, and reloads the sale and the register", async () => {
    cancelSale.mockRejectedValue(buildConflictError("SALE_CASH_REGISTER_CLOSED"));
    const { result, invalidateQueries, onCancelled } = renderCancelMutation();

    act(() =>
      result.current.mutate({ saleId: "sale-1", reason: "Venta duplicada" }),
    );

    await waitFor(() =>
      expect(result.current.errorMessage).toBe(
        "La caja en la que se registró esta venta ya se cerró, así que ya no se puede anular. La venta no cambió.",
      ),
    );
    expect(toast.error).not.toHaveBeenCalled();
    expect(onCancelled).not.toHaveBeenCalled();
    expect(invalidatedKeys(invalidateQueries)).toEqual(
      expect.arrayContaining([
        ["sales", "detail", "sale-1"],
        ["cash-registers", "open"],
      ]),
    );
  });
});
