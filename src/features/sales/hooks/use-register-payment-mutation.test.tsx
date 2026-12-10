import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createTestQueryClient } from "@/shared/test/render";
import { formatCurrency } from "@/shared/utils/format";

import type { RegisterPaymentOutput } from "../api/register-payment-response";
import { parseSaleDetailResponse } from "../api/sale-response";
import { buildSaleDetailPayload } from "../test/sale-detail-fixtures";
import { useRegisterPaymentMutation } from "./use-register-payment-mutation";

const { registerPayment } = vi.hoisted(() => ({
  registerPayment: vi.fn(),
}));

vi.mock("@/features/sales/api/register-payment.api", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("@/features/sales/api/register-payment.api")
  >()),
  registerPayment,
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

const saleBeforePayment = parseSaleDetailResponse(buildSaleDetailPayload());

function buildRegisteredPayment(
  pendingBalance: number,
  amount: number,
): RegisterPaymentOutput {
  return {
    payment: {
      id: "payment-3",
      saleId: "sale-1",
      cashRegisterId: "cash-2",
      userId: "user-1",
      amount,
      method: "TRANSFER",
      createdAt: "2026-12-08T15:00:00.000Z",
    },
    sale: {
      id: "sale-1",
      total: 130_000,
      pendingBalance,
      status: pendingBalance > 0 ? "PENDING" : "PAID",
    },
  };
}

function buildHttpError(status: number, code: string) {
  return new AxiosError("Request failed", "ERR_BAD_REQUEST", undefined, null, {
    status,
    statusText: "",
    headers: {},
    config: { headers: new AxiosHeaders() },
    data: { success: false, statusCode: status, code, message: "technical" },
  });
}

function renderRegisterPaymentMutation() {
  const queryClient = createTestQueryClient();
  const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");
  const onRegistered = vi.fn();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(
    () => useRegisterPaymentMutation({ saleId: "sale-1", onRegistered }),
    { wrapper },
  );

  return { result, queryClient, invalidateQueries, onRegistered };
}

function getInvalidatedKeys(
  invalidateQueries: ReturnType<
    typeof renderRegisterPaymentMutation
  >["invalidateQueries"],
) {
  return invalidateQueries.mock.calls.map(([filters]) => filters?.queryKey);
}

const paymentVariables = {
  saleId: "sale-1",
  amount: 20_000,
  method: "TRANSFER",
} as const;

describe("useRegisterPaymentMutation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("registers the payment and refreshes the sales, customers and registers", async () => {
    registerPayment.mockResolvedValue(buildRegisteredPayment(30_000, 20_000));
    const { result, invalidateQueries, onRegistered } =
      renderRegisterPaymentMutation();

    act(() => result.current.mutate(paymentVariables));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(registerPayment).toHaveBeenCalledWith(paymentVariables);
    expect(getInvalidatedKeys(invalidateQueries)).toEqual(
      expect.arrayContaining([["sales"], ["customers"], ["cash-registers"]]),
    );
    // A payment never touches memberships, stock or inventory (backend use case).
    expect(getInvalidatedKeys(invalidateQueries)).not.toContainEqual([
      "memberships",
    ]);
    expect(onRegistered).toHaveBeenCalledWith(
      buildRegisteredPayment(30_000, 20_000),
    );
    expect(toast.success).toHaveBeenCalledWith("Abono registrado", {
      description: `Se registró ${formatCurrency(20_000)}. Saldo pendiente: ${formatCurrency(30_000)}.`,
    });
  });

  it("says when the payment leaves the sale paid", async () => {
    registerPayment.mockResolvedValue(buildRegisteredPayment(0, 50_000));
    const { result } = renderRegisterPaymentMutation();

    act(() => result.current.mutate({ ...paymentVariables, amount: 50_000 }));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(toast.success).toHaveBeenCalledWith("Abono registrado", {
      description: `Se registró ${formatCurrency(50_000)}. La venta quedó pagada.`,
    });
  });

  it("keeps the cached sale detail complete: adds the payment and the new balance, never the partial sale", async () => {
    registerPayment.mockResolvedValue(buildRegisteredPayment(30_000, 20_000));
    const { result, queryClient } = renderRegisterPaymentMutation();
    queryClient.setQueryData(["sales", "detail", "sale-1"], saleBeforePayment);

    act(() => result.current.mutate(paymentVariables));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(queryClient.getQueryData(["sales", "detail", "sale-1"])).toEqual({
      ...saleBeforePayment,
      pendingBalance: 30_000,
      status: "PENDING",
      payments: [
        ...saleBeforePayment.payments,
        {
          id: "payment-3",
          cashRegisterId: "cash-2",
          userId: "user-1",
          amount: 20_000,
          method: "TRANSFER",
          createdAt: "2026-12-08T15:00:00.000Z",
        },
      ],
    });
  });

  it("does not add the payment twice when a refetch already brought it", async () => {
    registerPayment.mockResolvedValue(buildRegisteredPayment(30_000, 20_000));
    const { result, queryClient } = renderRegisterPaymentMutation();
    const alreadyRefetchedPayment = {
      id: "payment-3",
      cashRegisterId: "cash-2",
      userId: "user-1",
      amount: 20_000,
      method: "TRANSFER" as const,
      createdAt: "2026-12-08T15:00:00.000Z",
    };
    queryClient.setQueryData(["sales", "detail", "sale-1"], {
      ...saleBeforePayment,
      pendingBalance: 30_000,
      payments: [...saleBeforePayment.payments, alreadyRefetchedPayment],
    });

    act(() => result.current.mutate(paymentVariables));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(queryClient.getQueryData(["sales", "detail", "sale-1"])).toEqual({
      ...saleBeforePayment,
      pendingBalance: 30_000,
      status: "PENDING",
      payments: [...saleBeforePayment.payments, alreadyRefetchedPayment],
    });
  });

  it("writes nothing under the sale detail when it was not cached", async () => {
    registerPayment.mockResolvedValue(buildRegisteredPayment(30_000, 20_000));
    const { result, queryClient } = renderRegisterPaymentMutation();

    act(() => result.current.mutate(paymentVariables));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(
      queryClient.getQueryData(["sales", "detail", "sale-1"]),
    ).toBeUndefined();
  });

  it("keeps a refusal inline, in plain Spanish, and reloads the sale and the open register", async () => {
    registerPayment.mockRejectedValue(
      buildHttpError(400, "PAYMENT_AMOUNT_EXCEEDS_BALANCE"),
    );
    const { result, invalidateQueries, onRegistered } =
      renderRegisterPaymentMutation();

    act(() => result.current.mutate(paymentVariables));

    await waitFor(() =>
      expect(result.current.errorMessage).toBe(
        "El monto supera el saldo pendiente actual de la venta (puede que alguien haya registrado otro abono). Revisa el saldo actualizado y escribe un monto menor.",
      ),
    );
    expect(toast.error).not.toHaveBeenCalled();
    expect(onRegistered).not.toHaveBeenCalled();
    expect(getInvalidatedKeys(invalidateQueries)).toEqual(
      expect.arrayContaining([
        ["sales", "detail", "sale-1"],
        ["cash-registers", "open"],
      ]),
    );
  });
});
