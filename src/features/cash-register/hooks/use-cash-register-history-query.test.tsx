import { QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { CashRegisterHistoryItem } from "@/features/cash-register/types/cash-register.type";
import { queryKeys } from "@/shared/api/query-keys";
import { createTestQueryClient } from "@/shared/test/render";

import { useCashRegisterHistoryQuery } from "./use-cash-register-history-query";

const { getCashRegisters } = vi.hoisted(() => ({
  getCashRegisters: vi.fn(),
}));

vi.mock("@/features/cash-register/api/cash-register.api", () => ({ getCashRegisters }));

const closedRegister: CashRegisterHistoryItem = {
  id: "c01",
  registerNumber: 12,
  initialAmount: 60_000,
  openedAt: "2026-11-01T12:00:00Z",
  status: "CLOSED",
  closedAt: "2026-11-01T14:00:00Z",
  expectedAmount: 100_000,
  countedAmount: 100_000,
};

function renderHistoryQuery() {
  const queryClient = createTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useCashRegisterHistoryQuery(), {
    wrapper,
  });
  return { result, queryClient };
}

describe("useCashRegisterHistoryQuery", () => {
  beforeEach(() => {
    getCashRegisters.mockReset();
  });

  it("loads the cash register history under the history query key", async () => {
    getCashRegisters.mockResolvedValue([closedRegister]);
    const { result, queryClient } = renderHistoryQuery();

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([closedRegister]);
    expect(
      queryClient.getQueryData(queryKeys.cashRegisters.history()),
    ).toEqual([closedRegister]);
  });

  it("does not retry a failed load", async () => {
    getCashRegisters.mockRejectedValue(new Error("offline"));
    const { result } = renderHistoryQuery();

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(getCashRegisters).toHaveBeenCalledTimes(1);
  });
});
