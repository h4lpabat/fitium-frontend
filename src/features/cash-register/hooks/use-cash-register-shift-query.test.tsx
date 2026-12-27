import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getCashRegisterShift } from "@/features/cash-register/api/cash-register.api";
import { useCashRegisterShiftQuery } from "@/features/cash-register/hooks/use-cash-register-shift-query";
import type { CashRegisterShift } from "@/features/cash-register/types/cash-register.type";
import { queryKeys } from "@/shared/api/query-keys";

vi.mock("@/features/cash-register/api/cash-register.api", () => ({
  getCashRegisterShift: vi.fn(),
}));

const SHIFT: CashRegisterShift = {
  summary: {
    id: "register-1",
    status: "OPEN",
    openedAt: "2026-11-21T15:30:00.000Z",
    closedAt: null,
    registerNumber: 12,
    initialAmount: 150_000,
    paymentsByMethod: { CASH: 50_000, CARD: 0, TRANSFER: 0 },
    expectedCashNow: 200_000,
    expectedAmount: null,
    countedAmount: null,
    difference: null,
    salesCount: 1,
    cancelledSalesCount: 0,
    pendingBalanceTotal: 0,
  },
  movements: [],
  areSalesComplete: true,
};

function renderQueryHook<T>(hook: () => T) {
  // Default retries (3): the hook must turn them off itself.
  const queryClient = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity, retryDelay: 0 } },
  });

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  return { ...renderHook(hook, { wrapper }), queryClient };
}

describe("useCashRegisterShiftQuery", () => {
  beforeEach(() => {
    vi.mocked(getCashRegisterShift).mockReset();
  });

  it("stores the shift under its key and passes the abort signal", async () => {
    vi.mocked(getCashRegisterShift).mockResolvedValue(SHIFT);

    const { result, queryClient } = renderQueryHook(() =>
      useCashRegisterShiftQuery("register-1"),
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(SHIFT);
    expect(
      queryClient.getQueryData(["cash-registers", "shift", "register-1"]),
    ).toEqual(SHIFT);
    expect(getCashRegisterShift).toHaveBeenCalledWith(
      "register-1",
      expect.any(AbortSignal),
    );
  });

  it("reloads when a sale, payment or cancellation invalidates the cash-registers prefix", async () => {
    vi.mocked(getCashRegisterShift).mockResolvedValue(SHIFT);

    const { result, queryClient } = renderQueryHook(() =>
      useCashRegisterShiftQuery("register-1"),
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    await act(() =>
      queryClient.invalidateQueries({ queryKey: queryKeys.cashRegisters.all }),
    );

    expect(getCashRegisterShift).toHaveBeenCalledTimes(2);
  });

  it("does not retry on its own when it fails (the error state offers a retry)", async () => {
    vi.mocked(getCashRegisterShift).mockRejectedValue(new Error("boom"));

    const { result } = renderQueryHook(() =>
      useCashRegisterShiftQuery("register-1"),
    );

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(getCashRegisterShift).toHaveBeenCalledTimes(1);
  });

  it("does not ask for anything without a register", () => {
    renderQueryHook(() => useCashRegisterShiftQuery("  "));

    expect(getCashRegisterShift).not.toHaveBeenCalled();
  });
});
