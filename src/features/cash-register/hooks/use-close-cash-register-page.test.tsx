import { QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createTestQueryClient } from "@/shared/test/render";
import type { CashRegisterCloseDetail } from "@/features/cash-register/types/cash-register.type";

import { useCloseCashRegisterPage } from "./use-close-cash-register-page";

const { getCashRegisterCloseDetail } = vi.hoisted(() => ({
  getCashRegisterCloseDetail: vi.fn(),
}));

vi.mock("@/features/cash-register/api/cash-register.api", () => ({
  getCashRegisterCloseDetail,
  closeCashRegister: vi.fn(),
  getCashRegisterErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

const openRegister: CashRegisterCloseDetail = {
  id: "7",
  registerNumber: 12,
  initialAmount: 100_000,
  openedAt: "2026-11-20T13:00:00.000Z",
  status: "OPEN",
  closedAt: null,
  cashMovement: 50_000,
  expectedAmount: 150_000,
  countedAmount: null,
};

function renderPageHook(route: string) {
  const queryClient = createTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[route]}>
        <Routes>
          <Route path="/cerrar/:id" element={children} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
  return renderHook(() => useCloseCashRegisterPage(), { wrapper });
}

describe("useCloseCashRegisterPage", () => {
  beforeEach(() => {
    getCashRegisterCloseDetail.mockReset();
  });

  it("loads the register from the trimmed route id and derives the summary amounts", async () => {
    getCashRegisterCloseDetail.mockResolvedValue(openRegister);
    const { result } = renderPageHook("/cerrar/%207%20");

    await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
    expect(getCashRegisterCloseDetail).toHaveBeenCalledWith("7");
    expect(result.current.amounts).toEqual({
      initialAmount: 100_000,
      expectedAmount: 150_000,
      cashMovement: 50_000,
      countedAmount: null,
      difference: null,
    });
    expect(result.current.isClosed).toBe(false);
  });

  it("treats invalid stored amounts as unavailable", async () => {
    getCashRegisterCloseDetail.mockResolvedValue({
      ...openRegister,
      registerNumber: 12,
      initialAmount: -5,
      cashMovement: Number.NaN,
      expectedAmount: Number.NaN,
    });
    const { result } = renderPageHook("/cerrar/7");

    await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
    expect(result.current.amounts.initialAmount).toBeNull();
    expect(result.current.amounts.expectedAmount).toBeNull();
    expect(result.current.amounts.cashMovement).toBeNull();
  });

  it("shows the cash received during the shift as reported by the server", async () => {
    getCashRegisterCloseDetail.mockResolvedValue({
      ...openRegister,
      registerNumber: 12,
      initialAmount: 100_000,
      cashMovement: 80_000,
      expectedAmount: 180_000,
    });
    const { result } = renderPageHook("/cerrar/7");

    await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
    expect(result.current.amounts.cashMovement).toBe(80_000);
    expect(result.current.amounts.expectedAmount).toBe(180_000);
  });

  it("does not query when the route id is blank", () => {
    const { result } = renderPageHook("/cerrar/%20");

    expect(result.current.query.fetchStatus).toBe("idle");
    expect(getCashRegisterCloseDetail).not.toHaveBeenCalled();
  });
});
